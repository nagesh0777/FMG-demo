package com.app.config;

import com.app.entity.*;
import com.app.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Component
public class DataSeeder implements CommandLineRunner {

        @Autowired
        private UserRepository userRepository;
        @Autowired
        private CarrierRepository carrierRepository;
        @Autowired
        private FormRepository formRepository;
        @Autowired
        private ExtractedDataRepository extractedDataRepository;
        @Autowired
        private InsuranceProductRepository productRepository;
        @Autowired
        private InsurancePolicyRepository policyRepository;
        @Autowired
        private ClaimRequestRepository claimRequestRepository;
        @Autowired
        private PasswordEncoder passwordEncoder;

        @Override
        public void run(String... args) {
                // Seed carriers
                Carrier iciciLombard = seedCarrier("ICICI-LOMBARD", "ICICI Lombard General Insurance",
                                "claims@icicilombard.com", "+91-22-68282828");
                Carrier hdfcErgo = seedCarrier("HDFC-ERGO", "HDFC ERGO Health Insurance",
                                "claims@hdfcergo.com", "+91-22-69066060");
                Carrier starHealth = seedCarrier("STAR-HEALTH", "Star Health and Allied Insurance",
                                "claims@starhealth.in", "+91-44-28302100");

                // Seed FMG Admin
                seedUser("fmg_admin", "admin123", "FMG Administrator",
                                "admin@fmg.com", User.Role.FMG_ADMIN, null);

                // Seed FMG Employee
                seedUser("fmg_employee", "emp123", "FMG Claims Analyst",
                                "analyst@fmg.com", User.Role.FMG_EMPLOYEE, null);

                // Seed Carrier Users
                seedUser("icici_user", "carrier123", "ICICI Claims Manager",
                                "reviewer@icicilombard.com", User.Role.CARRIER_USER, iciciLombard);
                seedUser("hdfc_user", "carrier123", "HDFC Claims Manager",
                                "reviewer@hdfcergo.com", User.Role.CARRIER_USER, hdfcErgo);
                seedUser("star_user", "carrier123", "Star Health Claims Manager",
                                "reviewer@starhealth.in", User.Role.CARRIER_USER, starHealth);

                // ═══ Seed Insurance Products ═══
                InsuranceProduct adnd = seedProduct(
                                "AD_D",
                                "Accidental Death & Dismemberment",
                                "Provides coverage in case of accidental death or loss of limb, sight, speech, or hearing due to an accident. Includes worldwide coverage and 24/7 protection.",
                                "ACCIDENT",
                                new BigDecimal("100000"), new BigDecimal("5000000"),
                                new BigDecimal("1.80"), new BigDecimal("1.60"), new BigDecimal("1.40"));

                InsuranceProduct hap = seedProduct(
                                "HAP",
                                "Hospital Assurance Plan",
                                "Comprehensive hospitalization coverage including room charges, ICU, surgical fees, pre/post hospitalization expenses, and daycare procedures. Includes cashless facility at 5000+ network hospitals.",
                                "HEALTH",
                                new BigDecimal("200000"), new BigDecimal("10000000"),
                                new BigDecimal("2.50"), new BigDecimal("2.20"), new BigDecimal("2.00"));

                InsuranceProduct recuperative = seedProduct(
                                "RECUPERATIVE_CARE",
                                "Recuperative Care Insurance",
                                "Covers post-hospitalization recovery including home nursing, physiotherapy, rehabilitation, medical equipment rental, and convalescence benefits. Activated after minimum 3-day hospitalization.",
                                "RECOVERY",
                                new BigDecimal("50000"), new BigDecimal("2000000"),
                                new BigDecimal("1.50"), new BigDecimal("1.30"), new BigDecimal("1.10"));

                // ═══ Seed Sample Customers ═══
                User customer1 = seedUser("john_customer", "cust123", "John Anderson",
                                "john.anderson@email.com", User.Role.CUSTOMER, null);
                User customer2 = seedUser("priya_customer", "cust123", "Priya Sharma",
                                "priya.sharma@email.com", User.Role.CUSTOMER, null);

                System.out.println("=== DATA SEEDER: Default users, carriers, and insurance products initialized ===");

                // ═══ Seed Sample Policies for Customers ═══
                if (policyRepository.count() == 0 && customer1 != null && customer2 != null) {
                        seedSamplePolicies(customer1, customer2, adnd, hap, recuperative);
                        System.out.println("=== DATA SEEDER: Sample policies seeded ===");
                }

                // ═══ Seed Sample Claim Requests ═══
                if (claimRequestRepository.count() == 0 && customer1 != null) {
                        seedSampleClaimRequests(customer1);
                        System.out.println("=== DATA SEEDER: Sample claim requests seeded ===");
                }

                // Seed 7 sample claims (only if DB is empty)
                if (formRepository.count() == 0) {
                        seedSampleClaims(iciciLombard, hdfcErgo, starHealth);
                        System.out.println("=== DATA SEEDER: 7 sample claims seeded ===");
                }
        }

        // ═══════════════════════════════════════════════════
        // INSURANCE PRODUCTS
        // ═══════════════════════════════════════════════════

        private InsuranceProduct seedProduct(String code, String name, String description, String category,
                        BigDecimal minCov, BigDecimal maxCov,
                        BigDecimal rate1, BigDecimal rate2, BigDecimal rate3) {
                return productRepository.findByCode(code).orElseGet(() -> {
                        InsuranceProduct p = InsuranceProduct.builder()
                                        .code(code)
                                        .name(name)
                                        .description(description)
                                        .category(category)
                                        .minCoverage(minCov)
                                        .maxCoverage(maxCov)
                                        .premiumRate1Year(rate1)
                                        .premiumRate2Year(rate2)
                                        .premiumRate3Year(rate3)
                                        .build();
                        return productRepository.save(p);
                });
        }

        // ═══════════════════════════════════════════════════
        // SAMPLE POLICIES
        // ═══════════════════════════════════════════════════

        private void seedSamplePolicies(User customer1, User customer2,
                        InsuranceProduct adnd, InsuranceProduct hap, InsuranceProduct recuperative) {
                // Customer 1: Active HAP policy
                InsurancePolicy pol1 = InsurancePolicy.builder()
                                .policyNumber("FMG-POL-20250101-0001")
                                .customer(customer1)
                                .product(hap)
                                .tenureYears(2)
                                .coverageStartDate(LocalDate.of(2025, 1, 1))
                                .coverageEndDate(LocalDate.of(2027, 1, 1))
                                .sumInsured(new BigDecimal("500000"))
                                .premiumAmount(new BigDecimal("11000"))
                                .holderName(customer1.getFullName())
                                .holderEmail(customer1.getEmail())
                                .holderPhone("+91-9876543210")
                                .holderAddress("123 MG Road, Bangalore, India")
                                .holderDob("1990-05-15")
                                .nomineeFullName("Sarah Anderson")
                                .nomineeRelationship("Spouse")
                                .status(InsurancePolicy.PolicyStatus.ACTIVE)
                                .build();
                policyRepository.save(pol1);

                // Customer 1: Active AD&D policy
                InsurancePolicy pol2 = InsurancePolicy.builder()
                                .policyNumber("FMG-POL-20250315-0002")
                                .customer(customer1)
                                .product(adnd)
                                .tenureYears(1)
                                .coverageStartDate(LocalDate.of(2025, 3, 15))
                                .coverageEndDate(LocalDate.of(2026, 3, 15))
                                .sumInsured(new BigDecimal("1000000"))
                                .premiumAmount(new BigDecimal("18000"))
                                .holderName(customer1.getFullName())
                                .holderEmail(customer1.getEmail())
                                .holderPhone("+91-9876543210")
                                .holderAddress("123 MG Road, Bangalore, India")
                                .holderDob("1990-05-15")
                                .nomineeFullName("Sarah Anderson")
                                .nomineeRelationship("Spouse")
                                .status(InsurancePolicy.PolicyStatus.ACTIVE)
                                .build();
                policyRepository.save(pol2);

                // Customer 1: Expired policy
                InsurancePolicy pol3 = InsurancePolicy.builder()
                                .policyNumber("FMG-POL-20230601-0003")
                                .customer(customer1)
                                .product(recuperative)
                                .tenureYears(1)
                                .coverageStartDate(LocalDate.of(2023, 6, 1))
                                .coverageEndDate(LocalDate.of(2024, 6, 1))
                                .sumInsured(new BigDecimal("200000"))
                                .premiumAmount(new BigDecimal("3000"))
                                .holderName(customer1.getFullName())
                                .holderEmail(customer1.getEmail())
                                .holderPhone("+91-9876543210")
                                .holderAddress("123 MG Road, Bangalore, India")
                                .holderDob("1990-05-15")
                                .nomineeFullName("Sarah Anderson")
                                .nomineeRelationship("Spouse")
                                .status(InsurancePolicy.PolicyStatus.EXPIRED)
                                .build();
                policyRepository.save(pol3);

                // Customer 2: Active HAP policy
                InsurancePolicy pol4 = InsurancePolicy.builder()
                                .policyNumber("FMG-POL-20250801-0004")
                                .customer(customer2)
                                .product(hap)
                                .tenureYears(3)
                                .coverageStartDate(LocalDate.of(2025, 8, 1))
                                .coverageEndDate(LocalDate.of(2028, 8, 1))
                                .sumInsured(new BigDecimal("1000000"))
                                .premiumAmount(new BigDecimal("20000"))
                                .holderName(customer2.getFullName())
                                .holderEmail(customer2.getEmail())
                                .holderPhone("+91-9988776655")
                                .holderAddress("456 Park Street, Mumbai, India")
                                .holderDob("1988-11-22")
                                .nomineeFullName("Raj Sharma")
                                .nomineeRelationship("Husband")
                                .status(InsurancePolicy.PolicyStatus.ACTIVE)
                                .build();
                policyRepository.save(pol4);
        }

        // ═══════════════════════════════════════════════════
        // SAMPLE CLAIM REQUESTS
        // ═══════════════════════════════════════════════════

        private void seedSampleClaimRequests(User customer) {
                // Get customer's active HAP policy
                var policies = policyRepository.findByCustomerOrderByPurchasedAtDesc(customer);
                if (policies.isEmpty())
                        return;

                InsurancePolicy activePolicy = policies.get(0); // First one (FMG-POL-20250101-0001)

                // Claim 1: Received — waiting for FMG review
                ClaimRequest cr1 = ClaimRequest.builder()
                                .claimId("FMG-CLM-20260210-0001")
                                .customer(customer)
                                .policy(activePolicy)
                                .hospitalName("Apollo Hospital, Bangalore")
                                .admissionDate(LocalDate.of(2026, 2, 5))
                                .dischargeDate(LocalDate.of(2026, 2, 8))
                                .diagnosis("Acute Gastroenteritis")
                                .claimedAmount(new BigDecimal("45000"))
                                .claimFormFileName("claim_form_john.pdf")
                                .claimFormPath("/seed/demo/claim_form_john.pdf")
                                .dischargeBillFileName("discharge_bill_john.pdf")
                                .dischargeBillPath("/seed/demo/discharge_bill_john.pdf")
                                .tpaProcessingStatus(ClaimRequest.TpaStatus.RECEIVED)
                                .submittedAt(LocalDateTime.now().minusDays(3))
                                .build();
                claimRequestRepository.save(cr1);

                // Claim 2: Finalized — Approved
                ClaimRequest cr2 = ClaimRequest.builder()
                                .claimId("FMG-CLM-20260105-0002")
                                .customer(customer)
                                .policy(activePolicy)
                                .hospitalName("Manipal Hospital, Bangalore")
                                .admissionDate(LocalDate.of(2025, 12, 20))
                                .dischargeDate(LocalDate.of(2025, 12, 24))
                                .diagnosis("Dengue Fever — Platelet Transfusion")
                                .claimedAmount(new BigDecimal("78000"))
                                .claimFormFileName("claim_form_john_2.pdf")
                                .claimFormPath("/seed/demo/claim_form_john_2.pdf")
                                .dischargeBillFileName("discharge_bill_john_2.pdf")
                                .dischargeBillPath("/seed/demo/discharge_bill_john_2.pdf")
                                .tpaProcessingStatus(ClaimRequest.TpaStatus.FINALIZED)
                                .finalStatus(ClaimRequest.FinalStatus.APPROVED)
                                .carrierDecision("APPROVED")
                                .carrierReasonCode("RC001")
                                .carrierReasonMessage("Claim verified and approved. Payment processed.")
                                .carrierDecisionDate(LocalDateTime.now().minusDays(15))
                                .submittedAt(LocalDateTime.now().minusDays(20))
                                .processedAt(LocalDateTime.now().minusDays(18))
                                .build();
                claimRequestRepository.save(cr2);
        }

        // ═══════════════════════════════════════════════════
        // 7 Sample Claims — diverse global mix (existing)
        // ═══════════════════════════════════════════════════
        private void seedSampleClaims(Carrier icici, Carrier hdfc, Carrier star) {
                LocalDateTime now = LocalDateTime.now();

                seedClaim(
                                "claim_form_emma_johnson.pdf", "application/pdf", "PRIMARY",
                                Form.Status.PENDING_REVIEW, null, null, "fmg_admin",
                                now.minusDays(1),
                                "Emma Johnson", "Emma Johnson", "Female", "34",
                                "+1-415-555-0142", "emma.johnson@gmail.com", "MEM-20482",
                                "1247 Oak Street, San Francisco, CA 94102", "Self",
                                "POL-US-884721", "PID-30012", "BlueCross Platinum", "Health",
                                "BlueCross BlueShield", "Hospitalization",
                                "2025-01-15", "2026-01-15", "500000",
                                "St. Mary's Medical Center", "2026-01-28", "2026-02-02",
                                "Acute Appendicitis", "Surgical", "Dr. Michael Torres",
                                "Semi-Private", "BILL-90234", "2026-02-02",
                                "28500", "31200", "1800", "26700", "26700",
                                0.91);

                seedClaim(
                                "claim_form_liam_chen.jpg", "image/jpeg", "PRIMARY",
                                Form.Status.APPROVED, null, null, "fmg_admin",
                                now.minusDays(5),
                                "Liam Chen", "Liam Chen", "Male", "45",
                                "+61-2-9876-5432", "liam.chen@outlook.com", "MEM-10587",
                                "42 Harbour Road, Sydney NSW 2000, Australia", "Self",
                                "POL-AU-556310", "PID-20045", "Medibank Gold", "Health",
                                "Medibank Private", "Hospitalization",
                                "2025-06-01", "2026-06-01", "300000",
                                "Royal Prince Alfred Hospital", "2026-01-10", "2026-01-14",
                                "Pneumonia — Community Acquired", "Medical", "Dr. Sarah Liu",
                                "General Ward", "BILL-77120", "2026-01-14",
                                "12800", "14500", "920", "11880", "11880",
                                0.95);

                seedClaim(
                                "claim_form_sofia_martinez.pdf", "application/pdf", "PRIMARY",
                                Form.Status.CARRIER_APPROVED, icici, "SUB-A1B2C3D4", "fmg_employee",
                                now.minusDays(10),
                                "Sofia Martinez", "Sofia Martinez", "Female", "29",
                                "+34-612-345-678", "sofia.martinez@yahoo.es", "MEM-33891",
                                "Calle Gran Vía 28, Madrid 28013, Spain", "Self",
                                "POL-ES-771204", "PID-40078", "Sanitas Premium", "Health",
                                "Sanitas Seguros", "Outpatient",
                                "2025-03-01", "2026-03-01", "200000",
                                "Hospital Universitario La Paz", "2026-01-20", "2026-01-20",
                                "Migraine with Aura — MRI Scan", "Diagnostic", "Dr. Carlos Ruiz",
                                "N/A", "BILL-65001", "2026-01-20",
                                "4200", "4200", "280", "3920", "3920",
                                0.88);

                seedClaim(
                                "claim_form_james_okonkwo.png", "image/png", "PRIMARY",
                                Form.Status.CARRIER_REJECTED, hdfc, "SUB-E5F6G7H8", "fmg_admin",
                                now.minusDays(8),
                                "James Okonkwo", "James Okonkwo", "Male", "52",
                                "+44-20-7946-0958", "james.okonkwo@btinternet.com", "MEM-22564",
                                "15 Kensington High St, London W8 5NP, UK", "Self",
                                "POL-UK-339801", "PID-50023", "BUPA Essential", "Health",
                                "BUPA Health Insurance", "Hospitalization",
                                "2025-04-01", "2026-04-01", "750000",
                                "King's College Hospital", "2026-01-05", "2026-01-12",
                                "Type 2 Diabetes — Complications", "Medical", "Dr. Eleanor Wright",
                                "Private Room", "BILL-88430", "2026-01-12",
                                "62000", "68500", "4100", "57900", "57900",
                                0.78);

                seedClaim(
                                "claim_form_yuki_tanaka.pdf", "application/pdf", "PRIMARY",
                                Form.Status.MANUAL_REVIEW, null, null, "fmg_employee",
                                now.minusDays(3),
                                "Yuki Tanaka", "Yuki Tanaka", "Female", "38",
                                "+81-3-1234-5678", "yuki.tanaka@docomo.ne.jp", "MEM-44120",
                                "3-1-1 Marunouchi, Chiyoda-ku, Tokyo 100-0005, Japan", "Spouse",
                                "POL-JP-112890", "PID-60034", "Sompo Japan Shield", "Health",
                                "Sompo Japan Insurance", "Surgical",
                                "2025-07-01", "2026-07-01", "1000000",
                                "Tokyo University Hospital", "2026-02-01", "2026-02-06",
                                "Knee Arthroscopy — Meniscus Tear", "Surgical", "Dr. Kenji Yamamoto",
                                "Semi-Private", "BILL-99100", "2026-02-06",
                                "45000", "48200", "3200", "41800", "41800",
                                0.72);

                seedClaim(
                                "claim_form_ahmed_hassan.jpg", "image/jpeg", "PRIMARY",
                                Form.Status.PENDING_CARRIER_DECISION, star, "SUB-I9J0K1L2", "fmg_admin",
                                now.minusDays(2),
                                "Ahmed Hassan", "Ahmed Hassan", "Male", "41",
                                "+971-50-123-4567", "ahmed.hassan@emirates.net", "MEM-55903",
                                "Al Wasl Road, Jumeirah, Dubai, UAE", "Self",
                                "POL-AE-445620", "PID-70056", "Daman National", "Health",
                                "Daman Health Insurance", "Hospitalization",
                                "2025-09-01", "2026-09-01", "600000",
                                "Cleveland Clinic Abu Dhabi", "2026-02-05", "2026-02-09",
                                "Cardiac Catheterization — Blocked Artery", "Interventional", "Dr. Fatima Al-Mansouri",
                                "Private Suite", "BILL-71200", "2026-02-09",
                                "85000", "92300", "5500", "79500", "79500",
                                0.84);

                seedClaim(
                                "claim_form_olivia_dubois.pdf", "application/pdf", "PRIMARY",
                                Form.Status.PENDING_REVIEW, null, null, "fmg_admin",
                                now.minusHours(6),
                                "Olivia Dubois", "Olivia Dubois", "Female", "27",
                                "+33-6-12-34-56-78", "olivia.dubois@free.fr", "MEM-66718",
                                "15 Rue de Rivoli, 75001 Paris, France", "Self",
                                "POL-FR-228901", "PID-80019", "AXA Santé Plus", "Health",
                                "AXA France", "Hospitalization",
                                "2025-11-01", "2026-11-01", "400000",
                                "Hôpital Pitié-Salpêtrière", "2026-02-10", "2026-02-12",
                                "Fractured Tibia — Road Accident", "Surgical", "Dr. Jean-Pierre Martin",
                                "General Ward", "BILL-43010", "2026-02-12",
                                "22000", "25800", "1600", "20400", "20400",
                                0.93);
        }

        private void seedClaim(
                        String fileName, String fileType, String docType,
                        Form.Status status, Carrier carrier, String submissionId, String createdBy,
                        LocalDateTime uploadedAt,
                        String patientName, String customerName, String gender, String age,
                        String mobile, String email, String memberId,
                        String address, String relationship,
                        String policyNumber, String policyId, String policyName, String policyType,
                        String carrierName, String claimType,
                        String coverageStart, String coverageEnd, String sumInsured,
                        String hospitalName, String admissionDate, String dischargeDate,
                        String diagnosis, String treatmentType, String treatingDoctor,
                        String roomType, String billNumber, String billDate,
                        String claimedAmount, String finalBillAmount, String taxDeductions,
                        String netPayable, String recommendedPayable,
                        double confidence) {
                Form form = Form.builder()
                                .fileName(fileName)
                                .filePath("/seed/demo/" + fileName)
                                .fileType(fileType)
                                .fileSize((long) (Math.random() * 500000 + 100000))
                                .documentType(docType)
                                .documentName("Claim Form")
                                .createdBy(createdBy)
                                .status(status)
                                .assignedCarrier(carrier)
                                .submissionId(submissionId)
                                .uploadedAt(uploadedAt)
                                .build();

                if (carrier != null && submissionId != null) {
                        form.setSubmittedToCarrierAt(uploadedAt.plusHours(2));
                        form.setTpaRecommendation("APPROVE");
                        form.setTpaRecommendationReason("All validation rules passed.");
                }

                if (status == Form.Status.CARRIER_APPROVED) {
                        form.setCarrierFinalStatus(Form.CarrierDecision.APPROVED);
                        form.setCarrierReasonCode("CLM-APPROVED");
                        form.setCarrierReasonMessage(
                                        "Claim verified and approved. Payment will be processed within 7 business days.");
                        form.setCarrierDecisionDate(uploadedAt.plusDays(3));
                } else if (status == Form.Status.CARRIER_REJECTED) {
                        form.setCarrierFinalStatus(Form.CarrierDecision.REJECTED);
                        form.setCarrierReasonCode("PRE-EXISTING");
                        form.setCarrierReasonMessage(
                                        "Claim rejected due to pre-existing condition not disclosed during policy inception. Policy clause 4.2(b) applies.");
                        form.setCarrierDecisionDate(uploadedAt.plusDays(4));
                }

                formRepository.save(form);

                ExtractedData data = ExtractedData.builder()
                                .form(form)
                                .confidenceScore(confidence)
                                .patientName(patientName)
                                .customerName(customerName)
                                .gender(gender)
                                .age(age)
                                .mobileNumber(mobile)
                                .emailId(email)
                                .memberId(memberId)
                                .patientAddress(address)
                                .relationshipToPolicyholder(relationship)
                                .policyNumber(policyNumber)
                                .policyId(policyId)
                                .policyName(policyName)
                                .policyType(policyType)
                                .carrierName(carrierName)
                                .claimType(claimType)
                                .coverageStartDate(coverageStart)
                                .coverageEndDate(coverageEnd)
                                .sumInsured(sumInsured)
                                .hospitalName(hospitalName)
                                .admissionDate(admissionDate)
                                .dischargeDate(dischargeDate)
                                .diagnosis(diagnosis)
                                .treatmentType(treatmentType)
                                .treatingDoctor(treatingDoctor)
                                .roomType(roomType)
                                .billNumber(billNumber)
                                .billDate(billDate)
                                .claimedAmount(claimedAmount)
                                .finalBillAmount(finalBillAmount)
                                .taxDeductions(taxDeductions)
                                .netPayable(netPayable)
                                .recommendedPayableAmount(recommendedPayable)
                                .build();

                extractedDataRepository.save(data);
        }

        private Carrier seedCarrier(String code, String name, String email, String phone) {
                return carrierRepository.findByCode(code).orElseGet(() -> {
                        Carrier c = Carrier.builder()
                                        .code(code)
                                        .name(name)
                                        .contactEmail(email)
                                        .contactPhone(phone)
                                        .build();
                        return carrierRepository.save(c);
                });
        }

        private User seedUser(String username, String password, String fullName,
                        String email, User.Role role, Carrier carrier) {
                if (!userRepository.existsByUsername(username)) {
                        User user = User.builder()
                                        .username(username)
                                        .password(passwordEncoder.encode(password))
                                        .fullName(fullName)
                                        .email(email)
                                        .role(role)
                                        .carrier(carrier)
                                        .build();
                        return userRepository.save(user);
                }
                return userRepository.findByUsername(username).orElse(null);
        }
}
