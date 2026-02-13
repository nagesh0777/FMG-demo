package com.app.agent;

import com.app.agent.nodes.*;
import com.app.entity.Form;
import com.app.entity.ExtractedData;
import com.app.repository.FormRepository;
import com.app.repository.ExtractedDataRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@Service
public class AgentOrchestrator {

    @Autowired
    private OCRProcessingNode ocrProcessingNode;
    @Autowired
    private FormRepository formRepository;
    @Autowired
    private ExtractedDataRepository extractedDataRepository;
    @Autowired
    private com.app.service.ClaimValidationService validationService;

    private final com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();

    public void runPipeline(Form form) {
        try {
            System.out.println("═══ PIPELINE START: Form ID " + form.getId() + " ═══");

            // Initial Context
            AgentContext context = AgentContext.builder()
                    .form(form)
                    .fileContent(Files.readAllBytes(Path.of(form.getFilePath())))
                    .build();

            // Execute Python-based OCR Engine node
            System.out.println("  → Step 1: Calling OCR Engine...");
            context = ocrProcessingNode.execute(context);

            // Save Results
            if (context.getStructuredJson() != null) {
                System.out.println("  → Step 2: OCR + LLM completed. Parsing structured JSON...");
                String structuredJson = context.getStructuredJson();
                Form targetForm = form;

                // If this is a supporting doc, update the parent as the main claim entity
                if (form.getParentId() != null) {
                    targetForm = formRepository.findById(form.getParentId()).orElse(form);
                }

                ExtractedData data = extractedDataRepository.findByForm(targetForm).orElse(
                        ExtractedData.builder().form(targetForm).build());

                data.setRawText(context.getRawText());
                data.setStructuredJson(structuredJson);
                data.setConfidenceScore(context.getConfidenceScore());

                // Extract ALL flattened fields from structured JSON
                try {
                    com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(structuredJson);

                    // Category nodes
                    com.fasterxml.jackson.databind.JsonNode metadata = root.get("claim_metadata");
                    com.fasterxml.jackson.databind.JsonNode customer = root.get("customer_details");
                    com.fasterxml.jackson.databind.JsonNode hospital = root.get("hospitalization_details");
                    com.fasterxml.jackson.databind.JsonNode financial = root.get("financial_details");
                    com.fasterxml.jackson.databind.JsonNode summary = root.get("extraction_summary");

                    // ═══ Customer / Patient Details ═══
                    data.setPatientName(extractField(customer, "patient_name", "customer_name"));
                    data.setCustomerName(extractField(customer, "customer_name", "patient_name"));
                    data.setGender(extractField(customer, "gender"));
                    data.setAge(extractField(customer, "age"));
                    data.setMobileNumber(extractField(customer, "mobile_number", "phone"));
                    data.setEmailId(extractField(customer, "email_id", "email"));
                    data.setMemberId(extractField(customer, "member_id"));
                    data.setPatientAddress(extractField(customer, "patient_address", "address"));
                    data.setRelationshipToPolicyholder(extractField(customer, "relationship_to_policyholder"));

                    // ═══ Policy / Claim Metadata ═══
                    data.setPolicyNumber(extractField(metadata, "policy_number"));
                    data.setPolicyId(extractField(metadata, "policy_id"));
                    data.setPolicyName(extractField(metadata, "policy_name"));
                    data.setPolicyType(extractField(metadata, "policy_type"));
                    data.setCarrierName(extractField(metadata, "carrier_name"));
                    data.setCoverageStartDate(extractField(metadata, "coverage_start_date"));
                    data.setCoverageEndDate(extractField(metadata, "coverage_end_date"));
                    data.setSumInsured(extractField(metadata, "sum_insured"));

                    // ═══ Hospitalization Details ═══
                    data.setHospitalName(extractField(hospital, "hospital_name"));
                    data.setAdmissionDate(extractField(hospital, "admission_date"));
                    data.setDischargeDate(extractField(hospital, "discharge_date"));
                    data.setDiagnosis(extractField(hospital, "diagnosis"));
                    data.setTreatmentType(extractField(hospital, "treatment_type"));
                    data.setClaimType(extractField(hospital, "treatment_type", "claim_type"));
                    data.setTreatingDoctor(extractField(hospital, "treating_doctor"));
                    data.setRoomType(extractField(hospital, "room_type"));
                    data.setBillNumber(extractField(hospital, "bill_number"));
                    data.setBillDate(extractField(hospital, "bill_date"));

                    // ═══ Financial Details ═══
                    data.setClaimedAmount(extractField(financial, "claimed_amount"));
                    data.setFinalBillAmount(extractField(financial, "final_bill_amount"));
                    data.setTaxDeductions(extractField(financial, "tax_deductions"));
                    data.setNetPayable(extractField(financial, "net_payable"));

                    // ═══ Confidence ═══
                    if (summary != null && summary.has("average_confidence")) {
                        data.setConfidenceScore(summary.get("average_confidence").asDouble());
                    }

                    // ═══ Calculate recommended payable ═══
                    try {
                        double claimed = parseAmount(data.getClaimedAmount());
                        double billed = parseAmount(data.getFinalBillAmount());
                        double sumIns = parseAmount(data.getSumInsured());
                        double payable = Math.min(claimed, billed > 0 ? billed : claimed);
                        if (sumIns > 0) payable = Math.min(payable, sumIns);
                        data.setRecommendedPayableAmount(String.format("%.2f", payable));
                    } catch (Exception e) {
                        // Ignore calculation errors
                    }

                    // ═══ Fallback to older flat structure ═══
                    if (data.getPatientName() == null)
                        data.setPatientName(extractField(root, "patient_name"));
                    if (data.getPolicyNumber() == null)
                        data.setPolicyNumber(extractField(root, "policy_number"));
                    if (data.getHospitalName() == null)
                        data.setHospitalName(extractField(root, "hospital_name"));
                    if (data.getClaimedAmount() == null)
                        data.setClaimedAmount(extractField(root, "claimed_amount"));

                    System.out.println("  → Step 3: All fields mapped to DB entity");
                    System.out.println("    Patient: " + data.getPatientName());
                    System.out.println("    Policy: " + data.getPolicyNumber());
                    System.out.println("    Hospital: " + data.getHospitalName());
                    System.out.println("    Amount: " + data.getClaimedAmount());
                    System.out.println("    Diagnosis: " + data.getDiagnosis());
                    System.out.println("    Confidence: " + data.getConfidenceScore());

                } catch (Exception e) {
                    System.err.println("Failed to parse flattened fields: " + e.getMessage());
                    e.printStackTrace();
                }

                extractedDataRepository.save(data);
                System.out.println("  → Step 4: ExtractedData saved to DB (ID: " + data.getId() + ")");

                targetForm.setStatus(Form.Status.PENDING_REVIEW);
                formRepository.save(targetForm);

                if (form.getParentId() != null) {
                    form.setStatus(Form.Status.COMPLETED);
                    formRepository.save(form);
                }

                System.out.println("═══ PIPELINE COMPLETE: Form " + form.getId() + " → PENDING_REVIEW ═══");
            } else {
                System.err.println("═══ PIPELINE FAILED: No structured JSON from OCR engine ═══");
                form.setStatus(Form.Status.FAILED);
                formRepository.save(form);
            }

        } catch (Exception e) {
            System.err.println("═══ PIPELINE ERROR: " + e.getMessage() + " ═══");
            form.setStatus(Form.Status.FAILED);
            formRepository.save(form);
            e.printStackTrace();
        }
    }

    public void finalizeClaim(Form form, ExtractedData updatedData) {
        try {
            System.out.println("═══ FINALIZE: Form " + form.getId() + " ═══");

            ExtractedData existingData = extractedDataRepository.findByForm(form).orElseThrow();

            // Update ALL customer record fields
            if (updatedData.getPatientName() != null) existingData.setPatientName(updatedData.getPatientName());
            if (updatedData.getCustomerName() != null) existingData.setCustomerName(updatedData.getCustomerName());
            if (updatedData.getPolicyNumber() != null) existingData.setPolicyNumber(updatedData.getPolicyNumber());
            if (updatedData.getHospitalName() != null) existingData.setHospitalName(updatedData.getHospitalName());
            if (updatedData.getClaimedAmount() != null) existingData.setClaimedAmount(updatedData.getClaimedAmount());
            if (updatedData.getCarrierName() != null) existingData.setCarrierName(updatedData.getCarrierName());
            if (updatedData.getPolicyName() != null) existingData.setPolicyName(updatedData.getPolicyName());
            if (updatedData.getClaimType() != null) existingData.setClaimType(updatedData.getClaimType());
            if (updatedData.getAdmissionDate() != null) existingData.setAdmissionDate(updatedData.getAdmissionDate());
            if (updatedData.getDischargeDate() != null) existingData.setDischargeDate(updatedData.getDischargeDate());
            if (updatedData.getDiagnosis() != null) existingData.setDiagnosis(updatedData.getDiagnosis());
            if (updatedData.getTreatmentType() != null) existingData.setTreatmentType(updatedData.getTreatmentType());
            if (updatedData.getGender() != null) existingData.setGender(updatedData.getGender());
            if (updatedData.getAge() != null) existingData.setAge(updatedData.getAge());
            if (updatedData.getMobileNumber() != null) existingData.setMobileNumber(updatedData.getMobileNumber());
            if (updatedData.getEmailId() != null) existingData.setEmailId(updatedData.getEmailId());
            if (updatedData.getFinalBillAmount() != null) existingData.setFinalBillAmount(updatedData.getFinalBillAmount());

            // Re-parse structuredJson if it was updated in the audit step
            if (updatedData.getStructuredJson() != null && !updatedData.getStructuredJson().isEmpty()) {
                existingData.setStructuredJson(updatedData.getStructuredJson());
            }

            // Run Rule Engine
            System.out.println("  → Running Rule Engine...");
            List<com.app.service.ClaimValidationService.RuleResult> ruleResults = validationService
                    .validateClaim(existingData);
            existingData.setValidationResults(mapper.writeValueAsString(ruleResults));

            String decision = validationService.getOverallDecision(ruleResults);
            String reason = validationService.getDecisionReason(ruleResults);
            existingData.setDecisionReason(reason);

            System.out.println("  → Rule Engine Decision: " + decision);
            System.out.println("  → Reason: " + reason);

            extractedDataRepository.save(existingData);

            // Update Form Status
            form.setStatus(Form.Status.valueOf(decision));
            formRepository.save(form);

            System.out.println("═══ FINALIZE COMPLETE: " + decision + " ═══");
        } catch (Exception e) {
            System.err.println("═══ FINALIZE ERROR: " + e.getMessage() + " ═══");
            e.printStackTrace();
        }
    }

    private String extractField(com.fasterxml.jackson.databind.JsonNode node, String... keys) {
        if (node == null || node.isMissingNode())
            return null;
        for (String key : keys) {
            if (node.has(key) && !node.get(key).isNull()) {
                com.fasterxml.jackson.databind.JsonNode fieldNode = node.get(key);
                if (fieldNode.isObject() && fieldNode.has("value")) {
                    String val = fieldNode.get("value").asText();
                    return "NOT_DETECTED".equals(val) ? null : val;
                } else if (fieldNode.isValueNode()) {
                    String val = fieldNode.asText();
                    return "NOT_DETECTED".equals(val) ? null : val;
                }
            }
        }
        return null;
    }

    private double parseAmount(String raw) {
        if (raw == null || raw.isEmpty()) return 0;
        try {
            return Double.parseDouble(raw.replaceAll("[^0-9.]", ""));
        } catch (Exception e) {
            return 0;
        }
    }
}
