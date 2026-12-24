package com.insureflow.policy.repository;

import com.insureflow.policy.entity.Policy;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PolicyRepository extends JpaRepository<Policy, String> {

    Optional<Policy> findByPolicyNumberIgnoreCase(String policyNumber);

    boolean existsByPolicyNumberIgnoreCase(String policyNumber);

    Page<Policy> findByCustomerId(String customerId, Pageable pageable);

    // Pessimistic row lock prevents concurrent claim approvals from overspending available policy coverage
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Policy p WHERE p.id = :id OR UPPER(p.policyNumber) = UPPER(:id)")
    Optional<Policy> findByIdOrPolicyNumberForUpdate(@Param("id") String id);
}
