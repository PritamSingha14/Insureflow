package com.insureflow.user.repository;

import com.insureflow.user.entity.User;
import com.insureflow.user.enums.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, String> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    Page<User> findByRole(UserRole role, Pageable pageable);

    long countByRole(UserRole role);

    long countByRoleAndEnabledTrue(UserRole role);
}
