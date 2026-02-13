package com.app.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "claim_requests")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClaimRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String claimId; // Auto-generated: FMG-CLM-YYYYMMDD-XXXX

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "policy_id", nullable = false)
    private InsurancePolicy policy;

    // Hospitalization details (entered by customer)
    @Column(nullable = false)
    private String hospitalName;

    @Column(nullable = false)
    private LocalDate admissionDate;

    private LocalDate dischargeDate;

    private String diagnosis;

    private BigDecimal claimedAmount;

    // Document references (stored file paths)
    private String claimFormPath;
    private String claimFormFileName;

    private String dischargeBillPath;
    private String dischargeBillFileName;

    // Link to the Form entity once FMG processes it
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "form_id")
    private Form linkedForm;

    // Carrier assigned by FMG when approving the claim
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "assigned_carrier_id")
    private Carrier assignedCarrier;

    // TPA Processing Status (visible to customer)
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private TpaStatus tpaProcessingStatus = TpaStatus.RECEIVED;

    // Carrier decision (mirrored from Form for customer visibility)
    private String carrierDecision; // APPROVED, REJECTED, PENDING
    private String carrierReasonCode;
    @Column(columnDefinition = "TEXT")
    private String carrierReasonMessage;
    private LocalDateTime carrierDecisionDate;

    // Rejection reason (if rejected at FMG validation stage)
    @Column(columnDefinition = "TEXT")
    private String fmgRejectionReason;

    // Final status
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private FinalStatus finalStatus = FinalStatus.IN_PROGRESS;

    @Builder.Default
    private LocalDateTime submittedAt = LocalDateTime.now();

    private LocalDateTime processedAt;

    public enum TpaStatus {
        RECEIVED,
        UNDER_FMG_REVIEW,
        TENURE_REJECTED,
        SUBMITTED_TO_CARRIER,
        CARRIER_DECISION_RECEIVED,
        FINALIZED
    }

    public enum FinalStatus {
        IN_PROGRESS,
        APPROVED,
        REJECTED,
        PARTIALLY_APPROVED
    }
}
