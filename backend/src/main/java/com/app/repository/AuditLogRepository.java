package com.app.repository;

import com.app.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findByEntityTypeAndEntityIdOrderByTimestampDesc(String entityType, Long entityId);

    List<AuditLog> findByPerformedByOrderByTimestampDesc(String username);

    List<AuditLog> findAllByOrderByTimestampDesc();

    List<AuditLog> findTop100ByOrderByTimestampDesc();
}
