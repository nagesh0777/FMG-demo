package com.app.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "insurance_products")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InsuranceProduct {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String code; // AD_D, HAP, RECUPERATIVE_CARE

    @Column(nullable = false)
    private String name; // Accidental Death & Dismemberment, Hospital Assurance Plan, etc.

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    private String category; // HEALTH, ACCIDENT, RECOVERY

    private BigDecimal minCoverage;
    private BigDecimal maxCoverage;

    private BigDecimal premiumRate1Year; // Annual premium as percentage of coverage
    private BigDecimal premiumRate2Year;
    private BigDecimal premiumRate3Year;

    @Builder.Default
    private Boolean active = true;

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
