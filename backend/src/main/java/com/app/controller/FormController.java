package com.app.controller;

import com.app.agent.AgentOrchestrator;
import com.app.config.JwtAuthFilter;
import com.app.entity.Form;
import com.app.entity.Carrier;
import com.app.entity.ExtractedData;
import com.app.repository.FormRepository;
import com.app.repository.CarrierRepository;
import com.app.repository.ExtractedDataRepository;
import com.app.service.AuditService;
import com.app.service.StorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/forms")
public class FormController {

    @Autowired
    private StorageService storageService;
    @Autowired
    private FormRepository formRepository;
    @Autowired
    private AgentOrchestrator agentOrchestrator;
    @Autowired
    private ExtractedDataRepository extractedDataRepository;
    @Autowired
    private CarrierRepository carrierRepository;
    @Autowired
    private AuditService auditService;

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null ? auth.getName() : "anonymous";
    }

    private String getCurrentRole() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getDetails() instanceof JwtAuthFilter.JwtUserDetails details) {
            return details.getRole();
        }
        return "UNKNOWN";
    }

    @PostMapping("/upload")
    public ResponseEntity<?> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "document_type", defaultValue = "PRIMARY") String documentType,
            @RequestParam(value = "document_name", required = false) String documentName,
            @RequestParam(value = "parent_id", required = false) Long parentId) {
        try {
            if (file.getContentType() == null ||
                    (!file.getContentType().startsWith("image/") && !file.getContentType().equals("application/pdf"))) {
                return ResponseEntity.badRequest().body("Invalid file type. Only images and PDFs are supported.");
            }

            String path = storageService.store(file);

            // Evidence documents skip OCR/LLM — stored for records only
            boolean isEvidence = "EVIDENCE".equalsIgnoreCase(documentType);

            Form form = Form.builder()
                    .fileName(file.getOriginalFilename())
                    .filePath(path)
                    .fileType(file.getContentType())
                    .fileSize(file.getSize())
                    .documentType(documentType)
                    .documentName(documentName)
                    .parentId(parentId)
                    .createdBy(getCurrentUsername())
                    .status(isEvidence ? Form.Status.COMPLETED : Form.Status.PROCESSING)
                    .build();
            formRepository.save(form);

            String action = isEvidence ? "EVIDENCE_UPLOADED" : "CLAIM_CREATED";
            auditService.log(action, "CLAIM", form.getId(),
                    getCurrentUsername(), getCurrentRole(),
                    "Document uploaded: " + file.getOriginalFilename() + " (" + documentType + ")");

            // Only run AI pipeline for non-evidence documents
            if (!isEvidence) {
                CompletableFuture.runAsync(() -> agentOrchestrator.runPipeline(form));
            }

            return ResponseEntity.ok(Map.of("id", form.getId(), "status", form.getStatus()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/history")
    public List<Form> history() {
        return formRepository.findByParentIdIsNullOrderByUploadedAtDesc();
    }

    @GetMapping("/{id}/results")
    public ResponseEntity<?> results(@PathVariable Long id) {
        Form form = formRepository.findById(id).orElse(null);
        if (form == null)
            return ResponseEntity.notFound().build();

        Optional<ExtractedData> data = extractedDataRepository.findByForm(form);
        Map<String, Object> response = new HashMap<>();
        response.put("status", form.getStatus());
        response.put("data", data.orElse(null));
        response.put("tpaRecommendation", form.getTpaRecommendation());
        response.put("tpaRecommendationReason", form.getTpaRecommendationReason());
        response.put("carrierFinalStatus", form.getCarrierFinalStatus());
        response.put("carrierReasonCode", form.getCarrierReasonCode());
        response.put("carrierReasonMessage", form.getCarrierReasonMessage());
        response.put("carrierDecisionDate", form.getCarrierDecisionDate());
        response.put("assignedCarrier", form.getAssignedCarrier() != null ? form.getAssignedCarrier().getName() : null);

        // Include all child / supporting / evidence documents
        List<Form> children = formRepository.findByParentId(form.getId());
        List<Map<String, Object>> docs = new java.util.ArrayList<>();
        docs.add(Map.of(
                "id", form.getId(),
                "fileName", form.getFileName() != null ? form.getFileName() : "",
                "documentType", form.getDocumentType() != null ? form.getDocumentType() : "PRIMARY",
                "documentName", form.getDocumentName() != null ? form.getDocumentName() : "Claim Form",
                "uploadedAt", form.getUploadedAt() != null ? form.getUploadedAt().toString() : ""
        ));
        for (Form child : children) {
            java.util.Map<String, Object> doc = new java.util.LinkedHashMap<>();
            doc.put("id", child.getId());
            doc.put("fileName", child.getFileName() != null ? child.getFileName() : "");
            doc.put("documentType", child.getDocumentType() != null ? child.getDocumentType() : "");
            doc.put("documentName", child.getDocumentName() != null ? child.getDocumentName() : "");
            doc.put("uploadedAt", child.getUploadedAt() != null ? child.getUploadedAt().toString() : "");
            docs.add(doc);
        }
        response.put("documents", docs);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/image")
    public ResponseEntity<Resource> serveFile(@PathVariable Long id) {
        try {
            Form form = formRepository.findById(id).orElseThrow();
            Path file = Paths.get(form.getFilePath());
            Resource resource = new UrlResource(file.toUri());

            if (resource.exists() || resource.isReadable()) {
                return ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(form.getFileType()))
                        .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + form.getFileName() + "\"")
                        .body(resource);
            } else {
                throw new RuntimeException("Could not read file: " + form.getFileName());
            }
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/{id}/confirm")
    public ResponseEntity<?> confirm(@PathVariable Long id, @RequestBody ExtractedData updatedData) {
        try {
            Form form = formRepository.findById(id).orElseThrow();
            agentOrchestrator.finalizeClaim(form, updatedData);

            auditService.log("CLAIM_FINALIZED", "CLAIM", id,
                    getCurrentUsername(), getCurrentRole(),
                    "Claim finalized with status: " + form.getStatus());

            return ResponseEntity.ok(Map.of("id", form.getId(), "status", form.getStatus()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ======= SAVE EDITED EXTRACTED DATA (no rule engine) =======

    @PutMapping("/{id}/update-data")
    public ResponseEntity<?> updateData(@PathVariable Long id, @RequestBody Map<String, String> fields) {
        try {
            Form form = formRepository.findById(id).orElseThrow();
            ExtractedData data = extractedDataRepository.findByForm(form).orElseThrow();

            // Update only the fields that were sent
            if (fields.containsKey("patientName")) data.setPatientName(fields.get("patientName"));
            if (fields.containsKey("customerName")) data.setCustomerName(fields.get("customerName"));
            if (fields.containsKey("gender")) data.setGender(fields.get("gender"));
            if (fields.containsKey("age")) data.setAge(fields.get("age"));
            if (fields.containsKey("mobileNumber")) data.setMobileNumber(fields.get("mobileNumber"));
            if (fields.containsKey("emailId")) data.setEmailId(fields.get("emailId"));
            if (fields.containsKey("memberId")) data.setMemberId(fields.get("memberId"));
            if (fields.containsKey("patientAddress")) data.setPatientAddress(fields.get("patientAddress"));
            if (fields.containsKey("relationshipToPolicyholder")) data.setRelationshipToPolicyholder(fields.get("relationshipToPolicyholder"));
            if (fields.containsKey("policyNumber")) data.setPolicyNumber(fields.get("policyNumber"));
            if (fields.containsKey("policyId")) data.setPolicyId(fields.get("policyId"));
            if (fields.containsKey("policyName")) data.setPolicyName(fields.get("policyName"));
            if (fields.containsKey("policyType")) data.setPolicyType(fields.get("policyType"));
            if (fields.containsKey("carrierName")) data.setCarrierName(fields.get("carrierName"));
            if (fields.containsKey("claimType")) data.setClaimType(fields.get("claimType"));
            if (fields.containsKey("coverageStartDate")) data.setCoverageStartDate(fields.get("coverageStartDate"));
            if (fields.containsKey("coverageEndDate")) data.setCoverageEndDate(fields.get("coverageEndDate"));
            if (fields.containsKey("sumInsured")) data.setSumInsured(fields.get("sumInsured"));
            if (fields.containsKey("hospitalName")) data.setHospitalName(fields.get("hospitalName"));
            if (fields.containsKey("admissionDate")) data.setAdmissionDate(fields.get("admissionDate"));
            if (fields.containsKey("dischargeDate")) data.setDischargeDate(fields.get("dischargeDate"));
            if (fields.containsKey("diagnosis")) data.setDiagnosis(fields.get("diagnosis"));
            if (fields.containsKey("treatmentType")) data.setTreatmentType(fields.get("treatmentType"));
            if (fields.containsKey("treatingDoctor")) data.setTreatingDoctor(fields.get("treatingDoctor"));
            if (fields.containsKey("roomType")) data.setRoomType(fields.get("roomType"));
            if (fields.containsKey("billNumber")) data.setBillNumber(fields.get("billNumber"));
            if (fields.containsKey("billDate")) data.setBillDate(fields.get("billDate"));
            if (fields.containsKey("claimedAmount")) data.setClaimedAmount(fields.get("claimedAmount"));
            if (fields.containsKey("finalBillAmount")) data.setFinalBillAmount(fields.get("finalBillAmount"));
            if (fields.containsKey("taxDeductions")) data.setTaxDeductions(fields.get("taxDeductions"));
            if (fields.containsKey("netPayable")) data.setNetPayable(fields.get("netPayable"));
            if (fields.containsKey("recommendedPayableAmount")) data.setRecommendedPayableAmount(fields.get("recommendedPayableAmount"));
            if (fields.containsKey("insuranceType")) data.setInsuranceType(fields.get("insuranceType"));

            extractedDataRepository.save(data);

            auditService.log("CLAIM_DATA_UPDATED", "CLAIM", id,
                    getCurrentUsername(), getCurrentRole(),
                    "Updated " + fields.size() + " field(s): " + String.join(", ", fields.keySet()));

            return ResponseEntity.ok(Map.of("status", "saved", "updatedFields", fields.size()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ======= SUBMIT TO CARRIER =======

    @PostMapping("/{id}/submit-to-carrier")
    public ResponseEntity<?> submitToCarrier(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        try {
            Form form = formRepository.findById(id).orElseThrow();

            // Idempotent check
            if (form.getSubmissionId() != null) {
                return ResponseEntity.ok(Map.of(
                        "status", "already_submitted",
                        "submissionId", form.getSubmissionId()));
            }

            Long carrierId = body.get("carrierId") != null ? Long.parseLong(body.get("carrierId").toString()) : null;

            if (carrierId == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "carrierId is required"));
            }

            Carrier carrier = carrierRepository.findById(carrierId).orElse(null);
            if (carrier == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Carrier not found"));
            }

            // Generate idempotent submission ID
            String submissionId = "SUB-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

            form.setAssignedCarrier(carrier);
            form.setSubmissionId(submissionId);
            form.setStatus(Form.Status.SUBMITTED_TO_CARRIER);
            form.setSubmittedToCarrierAt(LocalDateTime.now());

            // Set TPA recommendation from validation
            ExtractedData data = form.getData();
            if (data != null && data.getValidationResults() != null) {
                // Determine recommendation from rule engine results
                if (data.getDecisionReason() != null && !data.getDecisionReason().isEmpty()) {
                    form.setTpaRecommendation("MANUAL_REVIEW");
                    form.setTpaRecommendationReason("Triggered rules: " + data.getDecisionReason());
                } else {
                    form.setTpaRecommendation("APPROVE");
                    form.setTpaRecommendationReason("All rules passed. Recommended for approval.");
                }
            }

            form.setStatus(Form.Status.PENDING_CARRIER_DECISION);
            formRepository.save(form);

            auditService.log("CLAIM_SUBMITTED_TO_CARRIER", "CLAIM", id,
                    getCurrentUsername(), getCurrentRole(),
                    "Submitted to carrier: " + carrier.getName() + " (ID: " + submissionId + ")");

            return ResponseEntity.ok(Map.of(
                    "status", "submitted",
                    "submissionId", submissionId,
                    "carrierName", carrier.getName(),
                    "carrierId", carrier.getId()));

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ======= TPA CALLBACK API =======

    @PostMapping("/callback")
    public ResponseEntity<?> carrierCallback(@RequestBody Map<String, String> payload) {
        try {
            String claimId = payload.get("claim_id");
            String carrierRefId = payload.get("carrier_reference_id");
            String finalStatus = payload.get("final_status");
            String reasonCode = payload.get("reason_code");
            String reasonMessage = payload.get("reason_message");

            Form form = formRepository.findById(Long.parseLong(claimId)).orElse(null);
            if (form == null) {
                return ResponseEntity.notFound().build();
            }

            form.setCarrierReferenceId(carrierRefId);
            form.setCarrierFinalStatus(Form.CarrierDecision.valueOf(finalStatus.toUpperCase()));
            form.setCarrierReasonCode(reasonCode);
            form.setCarrierReasonMessage(reasonMessage);
            form.setCarrierDecisionDate(LocalDateTime.now());

            if ("APPROVED".equalsIgnoreCase(finalStatus)) {
                form.setStatus(Form.Status.CARRIER_APPROVED);
            } else {
                form.setStatus(Form.Status.CARRIER_REJECTED);
            }

            formRepository.save(form);

            auditService.log("CARRIER_CALLBACK", "CLAIM", form.getId(),
                    "CARRIER_API", "CARRIER_USER",
                    "Callback: " + finalStatus + " | Ref: " + carrierRefId);

            return ResponseEntity.ok(Map.of("status", "callback_processed"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        try {
            Form form = formRepository.findById(id).orElseThrow();
            try {
                java.nio.file.Files.deleteIfExists(java.nio.file.Paths.get(form.getFilePath()));
            } catch (Exception e) {
                // Ignore if file doesn't exist
            }
            extractedDataRepository.findByForm(form).ifPresent(extractedDataRepository::delete);
            formRepository.delete(form);

            auditService.log("CLAIM_DELETED", "CLAIM", id,
                    getCurrentUsername(), getCurrentRole(), "Claim deleted");

            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to delete form: " + e.getMessage());
        }
    }
}
