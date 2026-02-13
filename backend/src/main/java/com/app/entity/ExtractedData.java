package com.app.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "extracted_data")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExtractedData {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "form_id")
    @com.fasterxml.jackson.annotation.JsonIgnore
    private Form form;

    @Column(columnDefinition = "TEXT")
    private String rawText;

    @Column(columnDefinition = "TEXT")
    private String structuredJson;

    @Column(columnDefinition = "TEXT")
    private String unclearFields;

    private Double confidenceScore;

    // ═══ Dashboard Metrics (Flattened for easy access) ═══

    // Customer / Patient
    private String patientName;
    private String customerName;
    private String gender;
    private String age;
    private String mobileNumber;
    private String emailId;
    private String memberId;
    @Column(columnDefinition = "TEXT")
    private String patientAddress;
    private String relationshipToPolicyholder;

    // Policy / Claim Metadata
    private String policyNumber;
    private String policyId;
    private String policyName;
    private String policyType;
    private String carrierName;
    private String claimType;
    private String coverageStartDate;
    private String coverageEndDate;
    private String sumInsured;

    // Hospitalization
    private String hospitalName;
    private String admissionDate;
    private String dischargeDate;
    private String diagnosis;
    private String treatmentType;
    private String treatingDoctor;
    private String roomType;
    private String billNumber;
    private String billDate;

    // Financial
    private String claimedAmount;
    private String finalBillAmount;
    private String taxDeductions;
    private String netPayable;
    private String recommendedPayableAmount;
    private String insuranceType;

    // Decision
    private String decisionReason;

    @Column(columnDefinition = "TEXT")
    private String validationResults; // JSON string of rule results

    @Builder.Default
    private LocalDateTime extractedAt = LocalDateTime.now();
}
