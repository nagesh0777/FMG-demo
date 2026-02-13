package com.app.controller;

import com.app.config.JwtAuthFilter;
import com.app.entity.*;
import com.app.repository.FormRepository;
import com.app.repository.CarrierRepository;
import com.app.service.AuditService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/carrier")
public class CarrierController {

    @Autowired
    private FormRepository formRepository;

    @Autowired
    private CarrierRepository carrierRepository;

    @Autowired
    private AuditService auditService;

    private Long getCurrentCarrierId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getDetails() instanceof JwtAuthFilter.JwtUserDetails details) {
            return details.getCarrierId();
        }
        return null;
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null ? auth.getName() : "unknown";
    }

    // ======= CARRIER DASHBOARD =======

    @GetMapping("/dashboard/stats")
    public ResponseEntity<?> getCarrierDashboardStats() {
        Long carrierId = getCurrentCarrierId();
        if (carrierId == null) {
            return ResponseEntity.status(403).body(Map.of("error", "No carrier context"));
        }

        Carrier carrier = carrierRepository.findById(carrierId).orElse(null);
        if (carrier == null)
            return ResponseEntity.notFound().build();

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("carrierName", carrier.getName());
        stats.put("totalAssigned", formRepository.countByAssignedCarrier(carrier));
        stats.put("pendingReview",
                formRepository.countByAssignedCarrierAndStatus(carrier, Form.Status.PENDING_CARRIER_DECISION) +
                        formRepository.countByAssignedCarrierAndStatus(carrier, Form.Status.SUBMITTED_TO_CARRIER));
        stats.put("approved",
                formRepository.countByAssignedCarrierAndStatus(carrier, Form.Status.CARRIER_APPROVED));
        stats.put("rejected",
                formRepository.countByAssignedCarrierAndStatus(carrier, Form.Status.CARRIER_REJECTED));

        return ResponseEntity.ok(stats);
    }

    // ======= LIST CLAIMS FOR CARRIER =======

    @GetMapping("/claims")
    public ResponseEntity<?> getCarrierClaims(@RequestParam(required = false) String status) {
        Long carrierId = getCurrentCarrierId();
        if (carrierId == null) {
            return ResponseEntity.status(403).body(Map.of("error", "No carrier context"));
        }

        Carrier carrier = carrierRepository.findById(carrierId).orElse(null);
        if (carrier == null)
            return ResponseEntity.notFound().build();

        List<Form> claims;
        if (status != null && !status.isEmpty()) {
            claims = formRepository.findByAssignedCarrierAndStatusOrderByUploadedAtDesc(
                    carrier, Form.Status.valueOf(status));
        } else {
            claims = formRepository.findByParentIdIsNullAndAssignedCarrierOrderByUploadedAtDesc(carrier);
        }

        List<Map<String, Object>> claimList = claims.stream().map(this::buildClaimSummary)
                .collect(Collectors.toList());

        return ResponseEntity.ok(claimList);
    }

    // ======= VIEW SINGLE CLAIM =======

    @GetMapping("/claims/{id}")
    public ResponseEntity<?> getClaimDetail(@PathVariable Long id) {
        Long carrierId = getCurrentCarrierId();
        Form form = formRepository.findById(id).orElse(null);
        if (form == null)
            return ResponseEntity.notFound().build();

        // Data isolation — carrier can only see their own claims
        if (carrierId != null && (form.getAssignedCarrier() == null ||
                !form.getAssignedCarrier().getId().equals(carrierId))) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }

        Map<String, Object> detail = buildClaimDetail(form);
        return ResponseEntity.ok(detail);
    }

    // ======= CARRIER DECISION =======

    @PostMapping("/claims/{id}/decision")
    public ResponseEntity<?> submitDecision(@PathVariable Long id, @RequestBody Map<String, String> body) {
        Long carrierId = getCurrentCarrierId();
        String username = getCurrentUsername();

        Form form = formRepository.findById(id).orElse(null);
        if (form == null)
            return ResponseEntity.notFound().build();

        // Data isolation check
        if (carrierId != null && (form.getAssignedCarrier() == null ||
                !form.getAssignedCarrier().getId().equals(carrierId))) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }

        String decision = body.get("decision"); // APPROVED or REJECTED
        String reasonCode = body.get("reasonCode");
        String reasonMessage = body.get("reasonMessage");

        // Generate carrier reference ID
        String carrierRefId = "CR-" + carrierId + "-" + System.currentTimeMillis();

        form.setCarrierFinalStatus(Form.CarrierDecision.valueOf(decision));
        form.setCarrierReferenceId(carrierRefId);
        form.setCarrierReasonCode(reasonCode);
        form.setCarrierReasonMessage(reasonMessage);
        form.setCarrierDecisionDate(LocalDateTime.now());

        if ("APPROVED".equals(decision)) {
            form.setStatus(Form.Status.CARRIER_APPROVED);
        } else {
            form.setStatus(Form.Status.CARRIER_REJECTED);
        }

        formRepository.save(form);

        auditService.log("CARRIER_DECISION_" + decision, "CLAIM", id,
                username, "CARRIER_USER",
                "Decision: " + decision + " | Reason: " + reasonCode + " — " + reasonMessage);

        return ResponseEntity.ok(Map.of(
                "status", "decision_recorded",
                "carrierReferenceId", carrierRefId,
                "finalStatus", decision));
    }

    // ======= HELPERS =======

    private Map<String, Object> buildClaimSummary(Form form) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", form.getId());
        m.put("status", form.getStatus());
        m.put("uploadedAt", form.getUploadedAt());
        m.put("submittedAt", form.getSubmittedToCarrierAt());
        m.put("tpaRecommendation", form.getTpaRecommendation());
        m.put("carrierDecision", form.getCarrierFinalStatus());

        ExtractedData data = form.getData();
        if (data != null) {
            m.put("patientName", data.getPatientName());
            m.put("policyNumber", data.getPolicyNumber());
            m.put("claimedAmount", data.getClaimedAmount());
            m.put("hospitalName", data.getHospitalName());
            m.put("carrierName", data.getCarrierName());
        }

        return m;
    }

    private Map<String, Object> buildClaimDetail(Form form) {
        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("id", form.getId());
        detail.put("submissionId", form.getSubmissionId());
        detail.put("status", form.getStatus());
        detail.put("documentType", form.getDocumentType());
        detail.put("fileName", form.getFileName());
        detail.put("uploadedAt", form.getUploadedAt());
        detail.put("submittedToCarrierAt", form.getSubmittedToCarrierAt());
        detail.put("tpaRecommendation", form.getTpaRecommendation());
        detail.put("tpaRecommendationReason", form.getTpaRecommendationReason());
        detail.put("carrierReferenceId", form.getCarrierReferenceId());
        detail.put("carrierFinalStatus", form.getCarrierFinalStatus());
        detail.put("carrierReasonCode", form.getCarrierReasonCode());
        detail.put("carrierReasonMessage", form.getCarrierReasonMessage());
        detail.put("carrierDecisionDate", form.getCarrierDecisionDate());

        ExtractedData data = form.getData();
        if (data != null) {
            Map<String, Object> extracted = new LinkedHashMap<>();

            // Customer / Patient
            extracted.put("patientName", data.getPatientName());
            extracted.put("customerName", data.getCustomerName());
            extracted.put("gender", data.getGender());
            extracted.put("age", data.getAge());
            extracted.put("mobileNumber", data.getMobileNumber());
            extracted.put("emailId", data.getEmailId());
            extracted.put("memberId", data.getMemberId());
            extracted.put("patientAddress", data.getPatientAddress());
            extracted.put("relationshipToPolicyholder", data.getRelationshipToPolicyholder());

            // Policy
            extracted.put("policyNumber", data.getPolicyNumber());
            extracted.put("policyId", data.getPolicyId());
            extracted.put("policyName", data.getPolicyName());
            extracted.put("policyType", data.getPolicyType());
            extracted.put("carrierName", data.getCarrierName());
            extracted.put("claimType", data.getClaimType());
            extracted.put("coverageStartDate", data.getCoverageStartDate());
            extracted.put("coverageEndDate", data.getCoverageEndDate());
            extracted.put("sumInsured", data.getSumInsured());

            // Hospitalization
            extracted.put("hospitalName", data.getHospitalName());
            extracted.put("admissionDate", data.getAdmissionDate());
            extracted.put("dischargeDate", data.getDischargeDate());
            extracted.put("diagnosis", data.getDiagnosis());
            extracted.put("treatmentType", data.getTreatmentType());
            extracted.put("treatingDoctor", data.getTreatingDoctor());
            extracted.put("roomType", data.getRoomType());
            extracted.put("billNumber", data.getBillNumber());
            extracted.put("billDate", data.getBillDate());

            // Financial
            extracted.put("claimedAmount", data.getClaimedAmount());
            extracted.put("finalBillAmount", data.getFinalBillAmount());
            extracted.put("taxDeductions", data.getTaxDeductions());
            extracted.put("netPayable", data.getNetPayable());
            extracted.put("recommendedPayableAmount", data.getRecommendedPayableAmount());

            // Meta
            extracted.put("confidenceScore", data.getConfidenceScore());
            extracted.put("structuredJson", data.getStructuredJson());
            extracted.put("validationResults", data.getValidationResults());
            extracted.put("decisionReason", data.getDecisionReason());

            detail.put("extractedData", extracted);
        }

        // Include all child / supporting documents
        List<Form> children = formRepository.findByParentId(form.getId());
        List<Map<String, Object>> docs = new ArrayList<>();
        // Add the primary document
        docs.add(Map.of(
            "id", form.getId(),
            "fileName", form.getFileName() != null ? form.getFileName() : "",
            "documentType", form.getDocumentType() != null ? form.getDocumentType() : "PRIMARY",
            "documentName", form.getDocumentName() != null ? form.getDocumentName() : "Claim Form",
            "uploadedAt", form.getUploadedAt() != null ? form.getUploadedAt().toString() : ""
        ));
        for (Form child : children) {
            Map<String, Object> doc = new LinkedHashMap<>();
            doc.put("id", child.getId());
            doc.put("fileName", child.getFileName() != null ? child.getFileName() : "");
            doc.put("documentType", child.getDocumentType() != null ? child.getDocumentType() : "");
            doc.put("documentName", child.getDocumentName() != null ? child.getDocumentName() : "");
            doc.put("uploadedAt", child.getUploadedAt() != null ? child.getUploadedAt().toString() : "");
            docs.add(doc);
        }
        detail.put("documents", docs);

        return detail;
    }
}
