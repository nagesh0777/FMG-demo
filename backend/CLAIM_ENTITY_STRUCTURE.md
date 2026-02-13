# Claim Processing Platform: Database Entity Structure

This document outlines the suggested JPA entity structure for the TPA (Third Party Administrator) claim processing platform.

## 1. ClaimCase Entity
The core entity representing a single claim submission.

```java
@Entity
@Table(name = "claim_cases")
public class ClaimCase {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String claimNumber; // e.g., FMG-2026-0001

    @Column(nullable = false)
    private String policyNumber;

    @Column(nullable = false)
    private String insuredName;

    @Enumerated(EnumType.STRING)
    private ClaimStatus status; // PENDING, PROCESSING, RULE_FAILURE, COMPLETED, CARRIER_REVIEW

    @OneToMany(mappedBy = "claimCase", cascade = CascadeType.ALL)
    private List<ClaimDocument> documents;

    @OneToOne(mappedBy = "claimCase", cascade = CascadeType.ALL)
    private ClaimResult extractionResult;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
```

## 2. ClaimDocument Entity
Represents the mandatory and additional documents uploaded for a claim.

```java
@Entity
@Table(name = "claim_documents")
public class ClaimDocument {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "claim_id")
    private ClaimCase claimCase;

    private String documentType; // CLAIM_FORM, MEDICAL_BILL, DISCHARGE_SUMMARY, ADDITIONAL
    private String fileName;
    private String s3Key; // Reference to storage
    private boolean isMandatory;
    
    @Column(columnDefinition = "TEXT")
    private String rawOcrText; // Raw text before structuring
}
```

## 3. ClaimResult Entity
Stores the structured JSON output from the AI Agent and Rule Engine results.

```java
@Entity
@Table(name = "claim_results")
public class ClaimResult {
    @Id
    private Long claimId;

    @OneToOne
    @MapsId
    private ClaimCase claimCase;

    @Column(columnDefinition = "LONGTEXT")
    private String structuredJson; // Final LLM Output

    @Column(columnDefinition = "TEXT")
    private String ruleEngineFeedback; // e.g., "Policy Mismatch", "Missing Signature"

    private Double confidenceScore;
    private LocalDateTime processedAt;
}
```

## 4. ClaimStatus Lifecycle
| Status | Description |
| :--- | :--- |
| `PENDING` | Case created, awaiting mandatory document uploads. |
| `PROCESSING` | Documents sent to OCR + LLM engine. |
| `RULE_FAILURE` | Extraction complete but failed business rule validation (e.g., date mismatch). |
| `COMPLETED` | Verified and ready for FMG Officer approval. |
| `CARRIER_REVIEW` | Approved by FMG, transmitted to the Carrier portal. |

## 5. User Roles (Future)
- **FMG_OFFICER**: Create claims, upload docs, audit AI results.
- **CARRIER_UNDERWRITER**: View approved claims, perform final audit, issue payout.
- **SYSTEM_ADMIN**: Manage rule engine parameters and user access.
