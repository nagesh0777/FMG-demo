package com.app.repository;

import com.app.entity.User;
import com.app.entity.Carrier;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);

    List<User> findByCarrier(Carrier carrier);

    List<User> findByRole(User.Role role);
}
