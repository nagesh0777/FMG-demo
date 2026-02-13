package com.app.repository;

import com.app.entity.Carrier;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;

public interface CarrierRepository extends JpaRepository<Carrier, Long> {
    Optional<Carrier> findByCode(String code);

    Optional<Carrier> findByName(String name);

    List<Carrier> findByActiveTrue();

    boolean existsByCode(String code);
}
