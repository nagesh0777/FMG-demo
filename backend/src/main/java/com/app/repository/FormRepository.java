package com.app.repository;

import com.app.entity.Form;
import com.app.entity.Carrier;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface FormRepository extends JpaRepository<Form, Long> {
    List<Form> findAllByOrderByUploadedAtDesc();

    // Carrier-scoped queries (tenant isolation)
    List<Form> findByAssignedCarrierOrderByUploadedAtDesc(Carrier carrier);

    List<Form> findByAssignedCarrierAndStatusOrderByUploadedAtDesc(Carrier carrier, Form.Status status);

    // Dashboard counters
    long countByStatus(Form.Status status);

    long countByAssignedCarrier(Carrier carrier);

    long countByAssignedCarrierAndStatus(Carrier carrier, Form.Status status);

    long countByAssignedCarrierAndCarrierFinalStatus(Carrier carrier, Form.CarrierDecision decision);

    // Idempotent submission check
    Optional<Form> findBySubmissionId(String submissionId);

    // FMG scoped queries
    List<Form> findByStatusOrderByUploadedAtDesc(Form.Status status);

    List<Form> findByParentIdIsNullOrderByUploadedAtDesc();

    // Top-level claims only (no child docs)
    List<Form> findByParentIdIsNullAndAssignedCarrierOrderByUploadedAtDesc(Carrier carrier);

    // Child / supporting documents
    List<Form> findByParentId(Long parentId);
}
