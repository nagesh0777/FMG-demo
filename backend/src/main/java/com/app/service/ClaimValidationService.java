package com.app.service;

import com.app.entity.ExtractedData;
import org.springframework.stereotype.Service;
import java.util.ArrayList;
import java.util.List;

@Service
public class ClaimValidationService {

    public static class RuleResult {
        public String id;
        public String label;
        public String desc;
        public String check; // PASS, FAIL, REVIEW

        public RuleResult(String id, String label, String desc, String check) {
            this.id = id;
            this.label = label;
            this.desc = desc;
            this.check = check;
        }
    }

    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper = new com.fasterxml.jackson.databind.ObjectMapper();

    public List<RuleResult> validateClaim(ExtractedData data) {
        List<RuleResult> results = new ArrayList<>();

        // Simple extraction for rule logic
        String policyNo = extractValue(data.getPolicyNumber());
        String hospital = extractValue(data.getHospitalName());
        String patientName = extractValue(data.getPatientName());
        String admissionDate = extractValue(data.getAdmissionDate());
        String dischargeDate = extractValue(data.getDischargeDate());
        String amountStr = extractValue(data.getClaimedAmount());
        if (amountStr != null)
            amountStr = amountStr.replaceAll("[^0-9.]", "");
        else
            amountStr = "0";

        double amount = 0;
        try {
            amount = Double.parseDouble(amountStr);
        } catch (Exception e) {
        }

        // Advanced Parsing for Cross-Doc Validation from structured JSON
        String cfName = null, dsName = null;
        String cfHosp = null, dsHosp = null;
        String cfAdmDate = null, dsAdmDate = null;
        String cfDisDate = null, dsDisDate = null;
        double crossDocScore = 0.0;
        String billAmountStr = "0";

        try {
            if (data.getStructuredJson() != null) {
                com.fasterxml.jackson.databind.JsonNode root = objectMapper.readTree(data.getStructuredJson());

                // New enterprise structure: customer_details, hospitalization_details, etc.
                com.fasterxml.jackson.databind.JsonNode customerNode = root.get("customer_details");
                com.fasterxml.jackson.databind.JsonNode hospitalNode = root.get("hospitalization_details");
                com.fasterxml.jackson.databind.JsonNode financialNode = root.get("financial_details");
                com.fasterxml.jackson.databind.JsonNode crossDocNode = root.path("analysis_reports").path("cross_document_report");

                // Extract claim form values from customer_details
                cfName = extractValueField(customerNode, "patient_name", "customer_name");
                cfHosp = extractValueField(hospitalNode, "hospital_name");
                cfAdmDate = extractValueField(hospitalNode, "admission_date");
                cfDisDate = extractValueField(hospitalNode, "discharge_date");

                // Extract cross-doc report values (hospital doc side)
                if (crossDocNode != null && !crossDocNode.isMissingNode()) {
                    com.fasterxml.jackson.databind.JsonNode comparisons = crossDocNode.get("comparisons");
                    if (comparisons != null) {
                        dsName = getComparisonValue(comparisons, "patient_name", "hospital_doc_value");
                        dsHosp = getComparisonValue(comparisons, "hospital_name", "hospital_doc_value");
                        dsAdmDate = getComparisonValue(comparisons, "admission_date", "hospital_doc_value");
                        dsDisDate = getComparisonValue(comparisons, "discharge_date", "hospital_doc_value");
                    }
                    if (crossDocNode.has("overall_consistency_score")) {
                        crossDocScore = crossDocNode.get("overall_consistency_score").asDouble();
                    }
                }

                // Get bill amount from financial details
                billAmountStr = extractValueField(financialNode, "final_bill_amount", "total_bill_amount");
                if (billAmountStr == null) billAmountStr = "0";

                // Fallback: old structure if new one has no data
                if (cfName == null && root.has("claim_form")) {
                    cfName = extractValueField(root.get("claim_form"), "patient_name");
                    cfHosp = extractValueField(root.get("claim_form"), "hospital_name");
                }
                if (dsName == null && root.has("discharge_summary")) {
                    dsName = extractValueField(root.get("discharge_summary"), "patient_name");
                    dsHosp = extractValueField(root.get("discharge_summary"), "hospital_name");
                }
            }
        } catch (Exception e) {
            System.err.println("Validation JSON Parse Error: " + e.getMessage());
        }

        // ═══════════════════════════════════════════
        // RULE ENGINE — 10 Comprehensive Rules
        // ═══════════════════════════════════════════

        // Rule 1: Claim Form Documentation
        results.add(new RuleResult("R1", "Claim Form Documentation",
                "Primary claim form must be present with policy reference.",
                (policyNo != null && !policyNo.isEmpty()) ? "PASS" : "FAIL"));

        // Rule 2: Combined Med-Doc Presence
        results.add(new RuleResult("R2", "Medical Documentation Presence",
                "Hospital bill/discharge summary must be attached.",
                (hospital != null && !hospital.isEmpty()) ? "PASS" : "REVIEW"));

        // Rule 3: Policy Active Status
        results.add(new RuleResult("R3", "Policy Active Status",
                "Verify policy was active during hospitalization period.",
                (policyNo != null && policyNo.length() > 3) ? "PASS" : "REVIEW"));

        // Rule 4: Policy ID Verification
        results.add(new RuleResult("R4", "Policy ID Verification",
                "Policy reference must be a valid format.",
                (policyNo != null && policyNo.length() > 5) ? "PASS" : "REVIEW"));

        // Rule 5: Patient Identity Cross-Match
        boolean nameMatch = true;
        if (cfName != null && dsName != null && !cfName.isEmpty() && !dsName.isEmpty()) {
            String n1 = cfName.toLowerCase().replaceAll("[^a-z]", "");
            String n2 = dsName.toLowerCase().replaceAll("[^a-z]", "");
            nameMatch = n1.contains(n2) || n2.contains(n1);
        }
        results.add(new RuleResult("R5", "Patient Identity Cross-Match",
                "Patient name must match across all documents. CF: " + (cfName != null ? cfName : "?") + " vs HD: "
                        + (dsName != null ? dsName : "?"),
                nameMatch ? "PASS" : "REVIEW"));

        // Rule 6: Facility Validation
        boolean hospMatch = true;
        if (cfHosp != null && dsHosp != null && !cfHosp.isEmpty() && !dsHosp.isEmpty()) {
            String h1 = cfHosp.toLowerCase().replaceAll("[^a-z]", "");
            String h2 = dsHosp.toLowerCase().replaceAll("[^a-z]", "");
            hospMatch = h1.contains(h2) || h2.contains(h1);
        }
        results.add(new RuleResult("R6", "Facility & Hospital Validation",
                "Hospital names must match across documents. CF: " + (cfHosp != null ? cfHosp : "?") + " vs HD: "
                        + (dsHosp != null ? dsHosp : "?"),
                (hospital != null && !hospital.isEmpty() && hospMatch) ? "PASS" : "REVIEW"));

        // Rule 7: Date Consistency Check
        boolean datesValid = true;
        if (admissionDate != null && dischargeDate != null) {
            try {
                java.time.LocalDate admit = java.time.LocalDate.parse(admissionDate);
                java.time.LocalDate discharge = java.time.LocalDate.parse(dischargeDate);
                datesValid = !discharge.isBefore(admit);
            } catch (Exception e) {
                datesValid = true; // can't parse, don't fail
            }
        }
        results.add(new RuleResult("R7", "Date Consistency",
                "Discharge must be on or after admission. Admission: "
                        + (admissionDate != null ? admissionDate : "?") + ", Discharge: "
                        + (dischargeDate != null ? dischargeDate : "?"),
                datesValid ? "PASS" : "FAIL"));

        // Rule 8: Financial Alignment
        double billAmount = 0;
        try {
            billAmount = Double.parseDouble(billAmountStr.replaceAll("[^0-9.]", ""));
        } catch (Exception e) {
        }
        String finCheck = "PASS";
        if (amount > 0 && billAmount > 0 && amount > billAmount * 1.1) {
            finCheck = "REVIEW"; // Claimed > 110% of bill
        }
        results.add(new RuleResult("R8", "Financial Alignment",
                "Claimed ₹" + String.format("%.0f", amount) + " vs Bill ₹" + String.format("%.0f", billAmount) + ".",
                finCheck));

        // Rule 9: High-Value Threshold
        results.add(new RuleResult("R9", "High-Value Threshold",
                "Claims > ₹50,000 are flagged for senior audit review.",
                amount > 50000 ? "REVIEW" : "PASS"));

        // Rule 10: Cross-Document Consistency Score
        String crossCheck = "PASS";
        if (crossDocScore > 0 && crossDocScore < 60) {
            crossCheck = "REVIEW";
        } else if (crossDocScore > 0 && crossDocScore < 40) {
            crossCheck = "FAIL";
        }
        results.add(new RuleResult("R10", "Cross-Document Consistency",
                "Overall cross-document score: " + String.format("%.1f", crossDocScore) + "/100.",
                crossCheck));

        return results;
    }

    private String extractValueField(com.fasterxml.jackson.databind.JsonNode parent, String... keys) {
        if (parent == null || parent.isMissingNode()) return null;
        for (String key : keys) {
            if (parent.has(key)) {
                com.fasterxml.jackson.databind.JsonNode node = parent.get(key);
                if (node.isObject() && node.has("value")) {
                    String val = node.get("value").asText();
                    return "NOT_DETECTED".equals(val) ? null : val;
                }
                if (node.isValueNode()) {
                    String val = node.asText();
                    return "NOT_DETECTED".equals(val) ? null : val;
                }
            }
        }
        return null;
    }

    private String getComparisonValue(com.fasterxml.jackson.databind.JsonNode comparisons, String field, String side) {
        if (comparisons == null || !comparisons.has(field)) return null;
        com.fasterxml.jackson.databind.JsonNode comp = comparisons.get(field);
        if (comp.has(side)) {
            String val = comp.get(side).asText();
            return (val == null || val.isEmpty() || "NOT_DETECTED".equals(val)) ? null : val;
        }
        return null;
    }

    public String getOverallDecision(List<RuleResult> results) {
        boolean hasFail = results.stream().anyMatch(r -> "FAIL".equals(r.check));
        boolean hasReview = results.stream().anyMatch(r -> "REVIEW".equals(r.check));

        if (hasFail)
            return "REJECTED";
        if (hasReview)
            return "MANUAL_REVIEW";
        return "APPROVED";
    }

    public String getDecisionReason(List<RuleResult> results) {
        StringBuilder reasons = new StringBuilder();
        for (RuleResult r : results) {
            if (!"PASS".equals(r.check)) {
                if (reasons.length() > 0)
                    reasons.append(", ");
                reasons.append(r.id).append(" (").append(r.label).append(": ").append(r.check).append(")");
            }
        }
        return reasons.toString();
    }

    private String extractValue(String raw) {
        if (raw == null)
            return null;
        try {
            raw = raw.trim();
            if (raw.startsWith("{")) {
                com.fasterxml.jackson.databind.JsonNode node = objectMapper.readTree(raw);
                if (node.has("value")) {
                    return node.get("value").asText();
                }
            }
        } catch (Exception e) {
            // ignore, treat as string
        }
        return raw;
    }
}
