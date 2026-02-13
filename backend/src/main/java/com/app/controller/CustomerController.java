package com.app.controller;

import com.app.entity.*;
import com.app.repository.*;
import com.app.service.AuditService;
import com.app.service.JwtService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/customer")
public class CustomerController {

        @Autowired
        private UserRepository userRepository;
        @Autowired
        private InsuranceProductRepository productRepository;
        @Autowired
        private InsurancePolicyRepository policyRepository;
        @Autowired
        private ClaimRequestRepository claimRequestRepository;
        @Autowired
        private FormRepository formRepository;
        @Autowired
        private AuditService auditService;
        @Autowired
        private PasswordEncoder passwordEncoder;
        @Autowired
        private JwtService jwtService;

        private String getCurrentUsername() {
                return SecurityContextHolder.getContext().getAuthentication().getName();
        }

        private User getCurrentCustomer() {
                return userRepository.findByUsername(getCurrentUsername())
                                .orElseThrow(() -> new RuntimeException("Customer not found"));
        }

        // ═══════════════════════════════════════════════════
        // REGISTRATION (Public endpoint — handled in AuthController)
        // ═══════════════════════════════════════════════════

        @PostMapping("/register")
        public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
                String username = body.get("username");
                String password = body.get("password");
                String fullName = body.get("fullName");
                String email = body.get("email");

                if (username == null || password == null || fullName == null) {
                        return ResponseEntity.badRequest()
                                        .body(Map.of("error", "Username, password, and full name are required"));
                }

                if (userRepository.existsByUsername(username)) {
                        return ResponseEntity.badRequest().body(Map.of("error", "Username already taken"));
                }

                User customer = User.builder()
                                .username(username)
                                .password(passwordEncoder.encode(password))
                                .fullName(fullName)
                                .email(email != null ? email : "")
                                .role(User.Role.CUSTOMER)
                                .build();

                userRepository.save(customer);

                // Auto login — generate token
                String token = jwtService.generateToken(customer.getUsername(), customer.getRole().name(), null);

                auditService.log("CUSTOMER_REGISTERED", "USER", customer.getId(),
                                customer.getUsername(), "CUSTOMER", "New customer registered: " + fullName);

                return ResponseEntity.ok(Map.of(
                                "token", token,
                                "username", customer.getUsername(),
                                "fullName", customer.getFullName(),
                                "role", customer.getRole().name(),
                                "carrierId", "",
                                "carrierName", ""));
        }

        // ═══════════════════════════════════════════════════
        // INSURANCE PRODUCTS
        // ═══════════════════════════════════════════════════

        @GetMapping("/products")
        public ResponseEntity<?> getProducts() {
                List<InsuranceProduct> products = productRepository.findByActiveTrue();
                List<Map<String, Object>> result = products.stream().map(p -> {
                        Map<String, Object> m = new LinkedHashMap<>();
                        m.put("id", p.getId());
                        m.put("code", p.getCode());
                        m.put("name", p.getName());
                        m.put("description", p.getDescription());
                        m.put("category", p.getCategory());
                        m.put("minCoverage", p.getMinCoverage());
                        m.put("maxCoverage", p.getMaxCoverage());
                        m.put("premiumRate1Year", p.getPremiumRate1Year());
                        m.put("premiumRate2Year", p.getPremiumRate2Year());
                        m.put("premiumRate3Year", p.getPremiumRate3Year());
                        return m;
                }).collect(Collectors.toList());
                return ResponseEntity.ok(result);
        }

        // ═══════════════════════════════════════════════════
        // POLICY PURCHASE
        // ═══════════════════════════════════════════════════

        @PostMapping("/policies/purchase")
        public ResponseEntity<?> purchasePolicy(@RequestBody Map<String, Object> body) {
                User customer = getCurrentCustomer();

                Long productId = Long.valueOf(body.get("productId").toString());
                Integer tenure = Integer.valueOf(body.get("tenure").toString());
                BigDecimal sumInsured = new BigDecimal(body.get("sumInsured").toString());

                InsuranceProduct product = productRepository.findById(productId)
                                .orElseThrow(() -> new RuntimeException("Product not found"));

                // Validate coverage range
                if (sumInsured.compareTo(product.getMinCoverage()) < 0
                                || sumInsured.compareTo(product.getMaxCoverage()) > 0) {
                        return ResponseEntity.badRequest().body(Map.of("error",
                                        "Coverage amount must be between ₹" + product.getMinCoverage() + " and ₹"
                                                        + product.getMaxCoverage()));
                }

                // Validate tenure
                if (tenure != 1 && tenure != 2 && tenure != 3) {
                        return ResponseEntity.badRequest().body(Map.of("error", "Tenure must be 1, 2, or 3 years"));
                }

                // Generate policy number
                String policyNumber = "FMG-POL-" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"))
                                + "-" + String.format("%04d", (int) (Math.random() * 9999) + 1);

                LocalDate startDate = LocalDate.now();
                LocalDate endDate = startDate.plusYears(tenure);

                // Calculate premium
                BigDecimal rate = tenure == 1 ? product.getPremiumRate1Year()
                                : tenure == 2 ? product.getPremiumRate2Year()
                                                : product.getPremiumRate3Year();
                BigDecimal premium = sumInsured.multiply(rate).divide(new BigDecimal("100"));

                InsurancePolicy policy = InsurancePolicy.builder()
                                .policyNumber(policyNumber)
                                .customer(customer)
                                .product(product)
                                .tenureYears(tenure)
                                .coverageStartDate(startDate)
                                .coverageEndDate(endDate)
                                .sumInsured(sumInsured)
                                .premiumAmount(premium)
                                .holderName(body.getOrDefault("holderName", customer.getFullName()).toString())
                                .holderEmail(body.getOrDefault("holderEmail", customer.getEmail()).toString())
                                .holderPhone(body.getOrDefault("holderPhone", "").toString())
                                .holderAddress(body.getOrDefault("holderAddress", "").toString())
                                .holderDob(body.getOrDefault("holderDob", "").toString())
                                .nomineeFullName(body.getOrDefault("nomineeFullName", "").toString())
                                .nomineeRelationship(body.getOrDefault("nomineeRelationship", "").toString())
                                .build();

                policyRepository.save(policy);

                auditService.log("POLICY_PURCHASED", "POLICY", policy.getId(),
                                customer.getUsername(), "CUSTOMER",
                                "Policy " + policyNumber + " purchased — " + product.getName() + " — ₹" + sumInsured
                                                + " — " + tenure
                                                + " year(s)");

                return ResponseEntity.ok(buildPolicyMap(policy));
        }

        // ═══════════════════════════════════════════════════
        // MY POLICIES
        // ═══════════════════════════════════════════════════

        @GetMapping("/policies")
        public ResponseEntity<?> getMyPolicies() {
                User customer = getCurrentCustomer();
                List<InsurancePolicy> policies = policyRepository.findByCustomerOrderByPurchasedAtDesc(customer);

                // Auto-expire policies where endDate has passed
                LocalDate today = LocalDate.now();
                for (InsurancePolicy p : policies) {
                        if (p.getStatus() == InsurancePolicy.PolicyStatus.ACTIVE
                                        && today.isAfter(p.getCoverageEndDate())) {
                                p.setStatus(InsurancePolicy.PolicyStatus.EXPIRED);
                                policyRepository.save(p);
                        }
                }

                List<Map<String, Object>> result = policies.stream().map(this::buildPolicyMap)
                                .collect(Collectors.toList());
                return ResponseEntity.ok(result);
        }

        @GetMapping("/policies/{id}")
        public ResponseEntity<?> getPolicyDetail(@PathVariable Long id) {
                User customer = getCurrentCustomer();
                InsurancePolicy policy = policyRepository.findById(id).orElse(null);
                if (policy == null || !policy.getCustomer().getId().equals(customer.getId())) {
                        return ResponseEntity.status(404).body(Map.of("error", "Policy not found"));
                }
                return ResponseEntity.ok(buildPolicyMap(policy));
        }

        // ═══════════════════════════════════════════════════
        // CLAIM SUBMISSION
        // ═══════════════════════════════════════════════════

        @PostMapping("/claims/submit")
        public ResponseEntity<?> submitClaim(
                        @RequestParam("policyId") Long policyId,
                        @RequestParam("hospitalName") String hospitalName,
                        @RequestParam("admissionDate") String admissionDateStr,
                        @RequestParam(value = "dischargeDate", required = false) String dischargeDateStr,
                        @RequestParam(value = "diagnosis", required = false) String diagnosis,
                        @RequestParam(value = "claimedAmount", required = false) String claimedAmountStr,
                        @RequestParam("claimForm") MultipartFile claimForm,
                        @RequestParam("dischargeBill") MultipartFile dischargeBill) {
                User customer = getCurrentCustomer();

                // Validate policy
                InsurancePolicy policy = policyRepository.findById(policyId).orElse(null);
                if (policy == null || !policy.getCustomer().getId().equals(customer.getId())) {
                        return ResponseEntity.badRequest().body(Map.of("error", "Invalid policy"));
                }

                LocalDate admissionDate = LocalDate.parse(admissionDateStr);
                LocalDate dischargeDate = dischargeDateStr != null ? LocalDate.parse(dischargeDateStr) : null;

                // MANDATORY VALIDATION: Check if admission date falls within policy coverage
                if (!policy.coversDate(admissionDate)) {
                        return ResponseEntity.badRequest().body(Map.of(
                                        "error", "Policy not active on admission date. Coverage period: "
                                                        + policy.getCoverageStartDate() + " to "
                                                        + policy.getCoverageEndDate()));
                }

                // Generate claim ID
                String claimId = "FMG-CLM-" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"))
                                + "-" + String.format("%04d", (int) (Math.random() * 9999) + 1);

                // Save uploaded files
                try {
                        String uploadDir = "uploads/claims/" + claimId;
                        Path uploadPath = Paths.get(uploadDir);
                        Files.createDirectories(uploadPath);

                        String claimFormPath = uploadDir + "/" + claimForm.getOriginalFilename();
                        Files.write(Paths.get(claimFormPath), claimForm.getBytes());

                        String dischargeBillPath = uploadDir + "/" + dischargeBill.getOriginalFilename();
                        Files.write(Paths.get(dischargeBillPath), dischargeBill.getBytes());

                        BigDecimal claimedAmount = claimedAmountStr != null ? new BigDecimal(claimedAmountStr) : null;

                        ClaimRequest claim = ClaimRequest.builder()
                                        .claimId(claimId)
                                        .customer(customer)
                                        .policy(policy)
                                        .hospitalName(hospitalName)
                                        .admissionDate(admissionDate)
                                        .dischargeDate(dischargeDate)
                                        .diagnosis(diagnosis)
                                        .claimedAmount(claimedAmount)
                                        .claimFormPath(claimFormPath)
                                        .claimFormFileName(claimForm.getOriginalFilename())
                                        .dischargeBillPath(dischargeBillPath)
                                        .dischargeBillFileName(dischargeBill.getOriginalFilename())
                                        .build();

                        claimRequestRepository.save(claim);

                        auditService.log("CUSTOMER_CLAIM_SUBMITTED", "CLAIM_REQUEST", claim.getId(),
                                        customer.getUsername(), "CUSTOMER",
                                        "Claim " + claimId + " submitted for policy " + policy.getPolicyNumber());

                        return ResponseEntity.ok(buildClaimRequestMap(claim));

                } catch (Exception e) {
                        return ResponseEntity.status(500)
                                        .body(Map.of("error", "File upload failed: " + e.getMessage()));
                }
        }

        // ═══════════════════════════════════════════════════
        // MY CLAIMS
        // ═══════════════════════════════════════════════════

        @GetMapping("/claims")
        public ResponseEntity<?> getMyClaims() {
                User customer = getCurrentCustomer();
                List<ClaimRequest> claims = claimRequestRepository.findByCustomerOrderBySubmittedAtDesc(customer);
                List<Map<String, Object>> result = claims.stream().map(this::buildClaimRequestMap)
                                .collect(Collectors.toList());
                return ResponseEntity.ok(result);
        }

        @GetMapping("/claims/{id}")
        public ResponseEntity<?> getClaimDetail(@PathVariable Long id) {
                User customer = getCurrentCustomer();
                ClaimRequest claim = claimRequestRepository.findById(id).orElse(null);
                if (claim == null || !claim.getCustomer().getId().equals(customer.getId())) {
                        return ResponseEntity.status(404).body(Map.of("error", "Claim not found"));
                }
                return ResponseEntity.ok(buildClaimRequestMap(claim));
        }

        // ═══════════════════════════════════════════════════
        // CUSTOMER DASHBOARD STATS
        // ═══════════════════════════════════════════════════

        @GetMapping("/dashboard/stats")
        public ResponseEntity<?> getDashboardStats() {
                User customer = getCurrentCustomer();

                long activePolicies = policyRepository.countByCustomerAndStatus(customer,
                                InsurancePolicy.PolicyStatus.ACTIVE);
                long expiredPolicies = policyRepository.countByCustomerAndStatus(customer,
                                InsurancePolicy.PolicyStatus.EXPIRED);
                long totalClaims = claimRequestRepository.countByCustomer(customer);
                long approvedClaims = claimRequestRepository.countByCustomerAndFinalStatus(customer,
                                ClaimRequest.FinalStatus.APPROVED);
                long rejectedClaims = claimRequestRepository.countByCustomerAndFinalStatus(customer,
                                ClaimRequest.FinalStatus.REJECTED);
                long inProgressClaims = claimRequestRepository.countByCustomerAndFinalStatus(customer,
                                ClaimRequest.FinalStatus.IN_PROGRESS);

                return ResponseEntity.ok(Map.of(
                                "activePolicies", activePolicies,
                                "expiredPolicies", expiredPolicies,
                                "totalClaims", totalClaims,
                                "approvedClaims", approvedClaims,
                                "rejectedClaims", rejectedClaims,
                                "inProgressClaims", inProgressClaims,
                                "totalPolicies", activePolicies + expiredPolicies));
        }

        // ═══════════════════════════════════════════════════
        // HELPERS
        // ═══════════════════════════════════════════════════

        private Map<String, Object> buildPolicyMap(InsurancePolicy p) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", p.getId());
                m.put("policyNumber", p.getPolicyNumber());
                m.put("productName", p.getProduct().getName());
                m.put("productCode", p.getProduct().getCode());
                m.put("category", p.getProduct().getCategory());
                m.put("tenureYears", p.getTenureYears());
                m.put("coverageStartDate", p.getCoverageStartDate().toString());
                m.put("coverageEndDate", p.getCoverageEndDate().toString());
                m.put("sumInsured", p.getSumInsured());
                m.put("premiumAmount", p.getPremiumAmount());
                m.put("holderName", p.getHolderName());
                m.put("holderEmail", p.getHolderEmail());
                m.put("holderPhone", p.getHolderPhone());
                m.put("status", p.getStatus().name());
                m.put("isActive", p.isCurrentlyActive());
                m.put("purchasedAt", p.getPurchasedAt().toString());
                return m;
        }

        private Map<String, Object> buildClaimRequestMap(ClaimRequest c) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", c.getId());
                m.put("claimId", c.getClaimId());
                m.put("policyNumber", c.getPolicy().getPolicyNumber());
                m.put("productName", c.getPolicy().getProduct().getName());
                m.put("hospitalName", c.getHospitalName());
                m.put("admissionDate", c.getAdmissionDate().toString());
                m.put("dischargeDate", c.getDischargeDate() != null ? c.getDischargeDate().toString() : null);
                m.put("diagnosis", c.getDiagnosis());
                m.put("claimedAmount", c.getClaimedAmount());
                m.put("tpaProcessingStatus", c.getTpaProcessingStatus().name());
                m.put("carrierDecision", c.getCarrierDecision());
                m.put("carrierReasonCode", c.getCarrierReasonCode());
                m.put("carrierReasonMessage", c.getCarrierReasonMessage());
                m.put("carrierDecisionDate",
                                c.getCarrierDecisionDate() != null ? c.getCarrierDecisionDate().toString() : null);
                m.put("finalStatus", c.getFinalStatus().name());
                m.put("fmgRejectionReason", c.getFmgRejectionReason());
                m.put("submittedAt", c.getSubmittedAt().toString());
                m.put("claimFormFileName", c.getClaimFormFileName());
                m.put("dischargeBillFileName", c.getDischargeBillFileName());
                m.put("linkedFormId", c.getLinkedForm() != null ? c.getLinkedForm().getId() : null);

                // Status timeline
                List<Map<String, Object>> timeline = new ArrayList<>();
                timeline.add(Map.of("step", "Claim Submitted", "date", c.getSubmittedAt().toString(), "completed",
                                true));

                boolean underReview = c.getTpaProcessingStatus() != ClaimRequest.TpaStatus.RECEIVED;
                timeline.add(Map.of("step", "Under FMG Review", "date",
                                underReview && c.getProcessedAt() != null ? c.getProcessedAt().toString() : "",
                                "completed",
                                underReview));

                boolean submittedToCarrier = c.getTpaProcessingStatus() == ClaimRequest.TpaStatus.SUBMITTED_TO_CARRIER
                                || c.getTpaProcessingStatus() == ClaimRequest.TpaStatus.CARRIER_DECISION_RECEIVED
                                || c.getTpaProcessingStatus() == ClaimRequest.TpaStatus.FINALIZED;
                timeline.add(Map.of("step", "Submitted to Carrier", "date",
                                submittedToCarrier && c.getLinkedForm() != null
                                                && c.getLinkedForm().getSubmittedToCarrierAt() != null
                                                                ? c.getLinkedForm().getSubmittedToCarrierAt().toString()
                                                                : "",
                                "completed", submittedToCarrier));

                boolean carrierDecided = c.getCarrierDecision() != null;
                timeline.add(Map.of("step", "Carrier Decision Received", "date",
                                carrierDecided && c.getCarrierDecisionDate() != null
                                                ? c.getCarrierDecisionDate().toString()
                                                : "",
                                "completed", carrierDecided));

                boolean finalized = c.getTpaProcessingStatus() == ClaimRequest.TpaStatus.FINALIZED
                                || c.getTpaProcessingStatus() == ClaimRequest.TpaStatus.TENURE_REJECTED;
                timeline.add(Map.of("step", "Finalized", "date",
                                finalized ? (c.getProcessedAt() != null ? c.getProcessedAt().toString() : "") : "",
                                "completed",
                                finalized));

                m.put("timeline", timeline);

                return m;
        }
}
