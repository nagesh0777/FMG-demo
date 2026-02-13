package com.app.repository;

import com.app.entity.Carrier;
import com.app.entity.ClaimRequest;
import com.app.entity.User;
import com.app.entity.InsurancePolicy;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ClaimRequestRepository extends JpaRepository<ClaimRequest, Long> {
    List<ClaimRequest> findByCustomerOrderBySubmittedAtDesc(User customer);

    List<ClaimRequest> findByTpaProcessingStatusOrderBySubmittedAtDesc(ClaimRequest.TpaStatus status);

    List<ClaimRequest> findAllByOrderBySubmittedAtDesc();

    Optional<ClaimRequest> findByClaimId(String claimId);

    long countByCustomer(User customer);

    long countByCustomerAndFinalStatus(User customer, ClaimRequest.FinalStatus status);

    long countByTpaProcessingStatus(ClaimRequest.TpaStatus status);

    List<ClaimRequest> findByPolicy(InsurancePolicy policy);

    // Carrier-specific queries
    List<ClaimRequest> findByAssignedCarrierOrderBySubmittedAtDesc(Carrier carrier);

    List<ClaimRequest> findByAssignedCarrierAndTpaProcessingStatusOrderBySubmittedAtDesc(Carrier carrier,
            ClaimRequest.TpaStatus status);

    long countByAssignedCarrier(Carrier carrier);

    long countByAssignedCarrierAndFinalStatus(Carrier carrier, ClaimRequest.FinalStatus status);

    long countByAssignedCarrierAndTpaProcessingStatus(Carrier carrier, ClaimRequest.TpaStatus status);
}
