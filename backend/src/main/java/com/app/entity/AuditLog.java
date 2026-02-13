package com.app.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "audit_logs")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String action; // CLAIM_CREATED, CLAIM_SUBMITTED, CARRIER_APPROVED, etc.

    private String entityType; // CLAIM, CARRIER, USER
    private Long entityId;

    private String performedBy; // username
    private String performedByRole; // FMG_ADMIN, FMG_EMPLOYEE, CARRIER_USER

    @Column(columnDefinition = "TEXT")
    private String details; // JSON details of the action

    private String ipAddress;

    @Builder.Default
    private LocalDateTime timestamp = LocalDateTime.now();
}
