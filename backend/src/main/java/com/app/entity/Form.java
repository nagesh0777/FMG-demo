package com.app.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "forms")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Form {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String fileName;
    private String filePath;
    private String fileType;
    private Long fileSize;
    private String documentType;
    private String documentName;
    private Long parentId;

    // Submission tracking
    private String submissionId; // UUID for idempotent submission

    // Carrier assignment
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "carrier_id")
    private Carrier assignedCarrier;

    private String createdBy; // Username of FMG employee who created it

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Status status = Status.PENDING;

    // Carrier decision fields
    private String carrierReferenceId;

    @Enumerated(EnumType.STRING)
    private CarrierDecision carrierFinalStatus;

    private String carrierReasonCode;

    @Column(columnDefinition = "TEXT")
    private String carrierReasonMessage;

    private LocalDateTime carrierDecisionDate;
    private LocalDateTime submittedToCarrierAt;

    // TPA recommendation
    private String tpaRecommendation; // APPROVE, REJECT, MANUAL_REVIEW
    @Column(columnDefinition = "TEXT")
    private String tpaRecommendationReason;

    @Builder.Default
    private LocalDateTime uploadedAt = LocalDateTime.now();
    private LocalDateTime processedAt;

    @OneToOne(mappedBy = "form", cascade = CascadeType.ALL)
    private ExtractedData data;

    public enum Status {
        PENDING, PROCESSING, COMPLETED, FAILED,
        APPROVED, REJECTED, MANUAL_REVIEW, PENDING_REVIEW,
        SUBMITTED_TO_CARRIER, PENDING_CARRIER_DECISION,
        CARRIER_APPROVED, CARRIER_REJECTED,
        OVERRIDDEN
    }

    public enum CarrierDecision {
        APPROVED, REJECTED, PENDING
    }
}
