package com.app.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "insurance_policies")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InsurancePolicy {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String policyNumber; // Auto-generated: FMG-POL-YYYYMMDD-XXXX

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "product_id", nullable = false)
    private InsuranceProduct product;

    // Tenure
    @Column(nullable = false)
    private Integer tenureYears; // 1, 2, or 3

    @Column(nullable = false)
    private LocalDate coverageStartDate;

    @Column(nullable = false)
    private LocalDate coverageEndDate;

    // Coverage
    @Column(nullable = false)
    private BigDecimal sumInsured;

    private BigDecimal premiumAmount;

    // Personal details captured at purchase
    private String holderName;
    private String holderEmail;
    private String holderPhone;
    private String holderAddress;
    private String holderDob;
    private String nomineeFullName;
    private String nomineeRelationship;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private PolicyStatus status = PolicyStatus.ACTIVE;

    @Builder.Default
    private LocalDateTime purchasedAt = LocalDateTime.now();

    public enum PolicyStatus {
        ACTIVE,
        EXPIRED,
        CANCELLED,
        LAPSED
    }

    /**
     * Check if the policy covers a given admission date.
     */
    public boolean coversDate(LocalDate admissionDate) {
        if (admissionDate == null)
            return false;
        return !admissionDate.isBefore(coverageStartDate) && !admissionDate.isAfter(coverageEndDate);
    }

    /**
     * Check if the policy is currently active
     */
    public boolean isCurrentlyActive() {
        LocalDate today = LocalDate.now();
        return status == PolicyStatus.ACTIVE && !today.isAfter(coverageEndDate);
    }
}
