package com.app.repository;

import com.app.entity.InsurancePolicy;
import com.app.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface InsurancePolicyRepository extends JpaRepository<InsurancePolicy, Long> {
    List<InsurancePolicy> findByCustomerOrderByPurchasedAtDesc(User customer);

    List<InsurancePolicy> findByCustomerAndStatusOrderByPurchasedAtDesc(User customer,
            InsurancePolicy.PolicyStatus status);

    Optional<InsurancePolicy> findByPolicyNumber(String policyNumber);

    long countByCustomer(User customer);

    long countByCustomerAndStatus(User customer, InsurancePolicy.PolicyStatus status);
}
