package com.app.repository;

import com.app.entity.InsuranceProduct;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;

public interface InsuranceProductRepository extends JpaRepository<InsuranceProduct, Long> {
    Optional<InsuranceProduct> findByCode(String code);

    List<InsuranceProduct> findByActiveTrue();

    boolean existsByCode(String code);
}
