package com.app.controller;

import com.app.config.JwtAuthFilter;
import com.app.entity.*;
import com.app.repository.*;
import com.app.service.AuditService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/claim-requests")
public class ClaimRequestController {

    @Autowired
    private ClaimRequestRepository claimRequestRepository;
    @Autowired
    private InsurancePolicyRepository policyRepository;
    @Autowired
    private FormRepository formRepository;
    @Autowired
    private AuditService auditService;
    @Autowired
    private CarrierRepository carrierRepository;

    private String getCurrentUsername() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    // ═══════════════════════════════════════════════════
    // FMG: LIST ALL CLAIM REQUESTS (Claim Requests Queue)
    // ═══════════════════════════════════════════════════

    @GetMapping
    public ResponseEntity<?> getAllClaimRequests(@RequestParam(required = false) String status) {
        List<ClaimRequest> claims;
        if (status != null) {
            try {
                ClaimRequest.TpaStatus tpaStatus = ClaimRequest.TpaStatus.valueOf(status);
                claims = claimRequestRepository.findByTpaProcessingStatusOrderBySubmittedAtDesc(tpaStatus);
            } catch (IllegalArgumentException e) {
                claims = claimRequestRepository.findAllByOrderBySubmittedAtDesc();
            }
        } else {
            claims = claimRequestRepository.findAllByOrderBySubmittedAtDesc();
        }

        List<Map<String, Object>> result = claims.stream().map(this::buildClaimView).collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getClaimRequest(@PathVariable Long id) {
        ClaimRequest claim = claimRequestRepository.findById(id).orElse(null);
        if (claim == null) {
            return ResponseEntity.status(404).body(Map.of("error", "Claim request not found"));
        }
        return ResponseEntity.ok(buildClaimView(claim));
    }

    // ═══════════════════════════════════════════════════
    // FMG: VALIDATE & PROCESS CLAIM REQUEST
    // ═══════════════════════════════════════════════════

    @PostMapping("/{id}/validate")
    public ResponseEntity<?> validateClaimRequest(@PathVariable Long id) {
        String username = getCurrentUsername();
        ClaimRequest claim = claimRequestRepository.findById(id).orElse(null);
        if (claim == null) {
            return ResponseEntity.status(404).body(Map.of("error", "Claim request not found"));
        }

        InsurancePolicy policy = claim.getPolicy();

        // ═══ MANDATORY TENURE VALIDATION ═══
        // This is the critical check: admission_date must be within policy coverage
        // period
        LocalDate admissionDate = claim.getAdmissionDate();

        if (!policy.coversDate(admissionDate)) {
            // REJECT IMMEDIATELY — Policy not active on admission date
            claim.setTpaProcessingStatus(ClaimRequest.TpaStatus.TENURE_REJECTED);
            claim.setFinalStatus(ClaimRequest.FinalStatus.REJECTED);
            claim.setFmgRejectionReason("Policy not active on admission date. " +
                    "Admission date: " + admissionDate +
                    ", Coverage period: " + policy.getCoverageStartDate() + " to " + policy.getCoverageEndDate());
            claim.setProcessedAt(LocalDateTime.now());
            claimRequestRepository.save(claim);

            auditService.log("CLAIM_REQUEST_TENURE_REJECTED", "CLAIM_REQUEST", claim.getId(),
                    username, "FMG_EMPLOYEE",
                    "Claim " + claim.getClaimId() + " rejected: Policy not active on admission date");

            return ResponseEntity.ok(Map.of(
                    "status", "TENURE_REJECTED",
                    "message", "Claim rejected: Policy not active on admission date (" + admissionDate + ")",
                    "coverageStart", policy.getCoverageStartDate().toString(),
                    "coverageEnd", policy.getCoverageEndDate().toString(),
                    "admissionDate", admissionDate.toString()));
        }

        // Also verify policy status
        if (policy.getStatus() != InsurancePolicy.PolicyStatus.ACTIVE) {
            claim.setTpaProcessingStatus(ClaimRequest.TpaStatus.TENURE_REJECTED);
            claim.setFinalStatus(ClaimRequest.FinalStatus.REJECTED);
            claim.setFmgRejectionReason("Policy is not active. Current status: " + policy.getStatus());
            claim.setProcessedAt(LocalDateTime.now());
            claimRequestRepository.save(claim);

            auditService.log("CLAIM_REQUEST_POLICY_INACTIVE", "CLAIM_REQUEST", claim.getId(),
                    username, "FMG_EMPLOYEE",
                    "Claim " + claim.getClaimId() + " rejected: Policy status is " + policy.getStatus());

            return ResponseEntity.ok(Map.of(
                    "status", "POLICY_INACTIVE",
                    "message", "Claim rejected: Policy is " + policy.getStatus()));
        }

        // VALIDATION PASSED — Move to Under FMG Review
        claim.setTpaProcessingStatus(ClaimRequest.TpaStatus.UNDER_FMG_REVIEW);
        claim.setProcessedAt(LocalDateTime.now());
        claimRequestRepository.save(claim);

        auditService.log("CLAIM_REQUEST_VALIDATED", "CLAIM_REQUEST", claim.getId(),
                username, "FMG_EMPLOYEE",
                "Claim " + claim.getClaimId() + " passed tenure validation, under FMG review");

        return ResponseEntity.ok(Map.of(
                "status", "VALIDATED",
                "message", "Claim validated successfully. Tenure check passed. Ready for OCR/LLM processing.",
                "claimId", claim.getClaimId()));
    }

    // ═══════════════════════════════════════════════════
    // FMG: LINK CLAIM REQUEST TO PROCESSED FORM
    // ═══════════════════════════════════════════════════

    @PostMapping("/{id}/link-form/{formId}")
    public ResponseEntity<?> linkToForm(@PathVariable Long id, @PathVariable Long formId) {
        String username = getCurrentUsername();
        ClaimRequest claim = claimRequestRepository.findById(id).orElse(null);
        if (claim == null)
            return ResponseEntity.status(404).body(Map.of("error", "Claim request not found"));

        Form form = formRepository.findById(formId).orElse(null);
        if (form == null)
            return ResponseEntity.status(404).body(Map.of("error", "Form not found"));

        claim.setLinkedForm(form);
        claim.setTpaProcessingStatus(ClaimRequest.TpaStatus.SUBMITTED_TO_CARRIER);
        claimRequestRepository.save(claim);

        auditService.log("CLAIM_REQUEST_LINKED", "CLAIM_REQUEST", claim.getId(),
                username, "FMG_EMPLOYEE",
                "Claim " + claim.getClaimId() + " linked to Form #" + formId);

        return ResponseEntity.ok(Map.of("message", "Claim linked to form successfully"));
    }

    // ═══════════════════════════════════════════════════
    // FMG: UPDATE CLAIM REQUEST STATUS (approve → assign carrier)
    // ═══════════════════════════════════════════════════

    @PostMapping("/{id}/update-status")
    public ResponseEntity<?> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String username = getCurrentUsername();
        ClaimRequest claim = claimRequestRepository.findById(id).orElse(null);
        if (claim == null)
            return ResponseEntity.status(404).body(Map.of("error", "Claim request not found"));

        String newStatus = body.get("tpaStatus");
        String carrierId = body.get("carrierId");
        String carrierDecision = body.get("carrierDecision");
        String carrierReasonCode = body.get("carrierReasonCode");
        String carrierReasonMessage = body.get("carrierReasonMessage");

        // Assign carrier when FMG approves and submits to carrier
        if (carrierId != null && !carrierId.isEmpty()) {
            Carrier carrier = carrierRepository.findById(Long.valueOf(carrierId)).orElse(null);
            if (carrier == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Carrier not found"));
            }
            claim.setAssignedCarrier(carrier);
        }

        if (newStatus != null) {
            claim.setTpaProcessingStatus(ClaimRequest.TpaStatus.valueOf(newStatus));
        }

        if (carrierDecision != null) {
            claim.setCarrierDecision(carrierDecision);
            claim.setCarrierReasonCode(carrierReasonCode);
            claim.setCarrierReasonMessage(carrierReasonMessage);
            claim.setCarrierDecisionDate(LocalDateTime.now());

            if ("APPROVED".equals(carrierDecision)) {
                claim.setFinalStatus(ClaimRequest.FinalStatus.APPROVED);
                claim.setTpaProcessingStatus(ClaimRequest.TpaStatus.FINALIZED);
            } else if ("REJECTED".equals(carrierDecision)) {
                claim.setFinalStatus(ClaimRequest.FinalStatus.REJECTED);
                claim.setTpaProcessingStatus(ClaimRequest.TpaStatus.FINALIZED);
            }
        }

        claimRequestRepository.save(claim);

        auditService.log("CLAIM_REQUEST_STATUS_UPDATED", "CLAIM_REQUEST", claim.getId(),
                username, "FMG_EMPLOYEE",
                "Claim " + claim.getClaimId() + " status updated to " + claim.getTpaProcessingStatus());

        return ResponseEntity.ok(buildClaimView(claim));
    }

    // ═══════════════════════════════════════════════════
    // CARRIER: VIEW ASSIGNED CLAIM REQUESTS
    // ═══════════════════════════════════════════════════

    private Long getCurrentCarrierId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getDetails() instanceof JwtAuthFilter.JwtUserDetails details) {
            return details.getCarrierId();
        }
        return null;
    }

    @GetMapping("/carrier/assigned")
    public ResponseEntity<?> getCarrierAssignedClaims() {
        Long carrierId = getCurrentCarrierId();
        if (carrierId == null) {
            return ResponseEntity.status(403).body(Map.of("error", "No carrier context"));
        }
        Carrier carrier = carrierRepository.findById(carrierId).orElse(null);
        if (carrier == null)
            return ResponseEntity.notFound().build();

        List<ClaimRequest> claims = claimRequestRepository
                .findByAssignedCarrierOrderBySubmittedAtDesc(carrier);
        List<Map<String, Object>> result = claims.stream().map(this::buildClaimView).collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    @GetMapping("/carrier/assigned/stats")
    public ResponseEntity<?> getCarrierClaimStats() {
        Long carrierId = getCurrentCarrierId();
        if (carrierId == null) {
            return ResponseEntity.status(403).body(Map.of("error", "No carrier context"));
        }
        Carrier carrier = carrierRepository.findById(carrierId).orElse(null);
        if (carrier == null)
            return ResponseEntity.notFound().build();

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("total", claimRequestRepository.countByAssignedCarrier(carrier));
        stats.put("pending", claimRequestRepository.countByAssignedCarrierAndTpaProcessingStatus(
                carrier, ClaimRequest.TpaStatus.SUBMITTED_TO_CARRIER));
        stats.put("approved", claimRequestRepository.countByAssignedCarrierAndFinalStatus(
                carrier, ClaimRequest.FinalStatus.APPROVED));
        stats.put("rejected", claimRequestRepository.countByAssignedCarrierAndFinalStatus(
                carrier, ClaimRequest.FinalStatus.REJECTED));
        return ResponseEntity.ok(stats);
    }

    @PostMapping("/carrier/{id}/decision")
    public ResponseEntity<?> carrierDecision(@PathVariable Long id, @RequestBody Map<String, String> body) {
        Long carrierId = getCurrentCarrierId();
        if (carrierId == null) {
            return ResponseEntity.status(403).body(Map.of("error", "No carrier context"));
        }

        ClaimRequest claim = claimRequestRepository.findById(id).orElse(null);
        if (claim == null)
            return ResponseEntity.status(404).body(Map.of("error", "Claim request not found"));

        // Data isolation — carrier can only decide on claims assigned to them
        if (claim.getAssignedCarrier() == null || !claim.getAssignedCarrier().getId().equals(carrierId)) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }

        String decision = body.get("decision"); // APPROVED or REJECTED
        String reasonCode = body.get("reasonCode");
        String reasonMessage = body.get("reasonMessage");

        claim.setCarrierDecision(decision);
        claim.setCarrierReasonCode(reasonCode);
        claim.setCarrierReasonMessage(reasonMessage);
        claim.setCarrierDecisionDate(LocalDateTime.now());

        if ("APPROVED".equals(decision)) {
            claim.setFinalStatus(ClaimRequest.FinalStatus.APPROVED);
            claim.setTpaProcessingStatus(ClaimRequest.TpaStatus.FINALIZED);
        } else if ("REJECTED".equals(decision)) {
            claim.setFinalStatus(ClaimRequest.FinalStatus.REJECTED);
            claim.setTpaProcessingStatus(ClaimRequest.TpaStatus.FINALIZED);
        }

        claimRequestRepository.save(claim);

        String username = getCurrentUsername();
        auditService.log("CARRIER_CLAIM_DECISION_" + decision, "CLAIM_REQUEST", claim.getId(),
                username, "CARRIER_USER",
                "Carrier decision: " + decision + " for " + claim.getClaimId() + " | " + reasonCode + " — "
                        + reasonMessage);

        return ResponseEntity.ok(Map.of(
                "status", "decision_recorded",
                "decision", decision,
                "claimId", claim.getClaimId()));
    }

    // ═══════════════════════════════════════════════════
    // FMG: CLAIM REQUESTS STATS
    // ═══════════════════════════════════════════════════

    @GetMapping("/stats")
    public ResponseEntity<?> getStats() {
        long received = claimRequestRepository.countByTpaProcessingStatus(ClaimRequest.TpaStatus.RECEIVED);
        long underReview = claimRequestRepository.countByTpaProcessingStatus(ClaimRequest.TpaStatus.UNDER_FMG_REVIEW);
        long tenureRejected = claimRequestRepository.countByTpaProcessingStatus(ClaimRequest.TpaStatus.TENURE_REJECTED);
        long submittedToCarrier = claimRequestRepository
                .countByTpaProcessingStatus(ClaimRequest.TpaStatus.SUBMITTED_TO_CARRIER);
        long finalized = claimRequestRepository.countByTpaProcessingStatus(ClaimRequest.TpaStatus.FINALIZED);
        long total = claimRequestRepository.count();

        return ResponseEntity.ok(Map.of(
                "received", received,
                "underReview", underReview,
                "tenureRejected", tenureRejected,
                "submittedToCarrier", submittedToCarrier,
                "finalized", finalized,
                "total", total));
    }

    // ═══════════════════════════════════════════════════
    // HELPER
    // ═══════════════════════════════════════════════════

    private Map<String, Object> buildClaimView(ClaimRequest c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("claimId", c.getClaimId());
        m.put("customerName", c.getCustomer().getFullName());
        m.put("customerUsername", c.getCustomer().getUsername());
        m.put("policyNumber", c.getPolicy().getPolicyNumber());
        m.put("productName", c.getPolicy().getProduct().getName());
        m.put("productCode", c.getPolicy().getProduct().getCode());
        m.put("coverageStartDate", c.getPolicy().getCoverageStartDate().toString());
        m.put("coverageEndDate", c.getPolicy().getCoverageEndDate().toString());
        m.put("sumInsured", c.getPolicy().getSumInsured());
        m.put("policyStatus", c.getPolicy().getStatus().name());
        m.put("hospitalName", c.getHospitalName());
        m.put("admissionDate", c.getAdmissionDate().toString());
        m.put("dischargeDate", c.getDischargeDate() != null ? c.getDischargeDate().toString() : null);
        m.put("diagnosis", c.getDiagnosis());
        m.put("claimedAmount", c.getClaimedAmount());
        m.put("tpaProcessingStatus", c.getTpaProcessingStatus().name());
        m.put("carrierDecision", c.getCarrierDecision());
        m.put("carrierReasonCode", c.getCarrierReasonCode());
        m.put("carrierReasonMessage", c.getCarrierReasonMessage());
        m.put("finalStatus", c.getFinalStatus().name());
        m.put("fmgRejectionReason", c.getFmgRejectionReason());
        m.put("submittedAt", c.getSubmittedAt().toString());
        m.put("claimFormFileName", c.getClaimFormFileName());
        m.put("dischargeBillFileName", c.getDischargeBillFileName());
        m.put("linkedFormId", c.getLinkedForm() != null ? c.getLinkedForm().getId() : null);
        // Carrier assignment info (for FMG and carrier views, NOT customer)
        if (c.getAssignedCarrier() != null) {
            m.put("assignedCarrierId", c.getAssignedCarrier().getId());
            m.put("assignedCarrierName", c.getAssignedCarrier().getName());
            m.put("assignedCarrierCode", c.getAssignedCarrier().getCode());
        }
        return m;
    }
}
