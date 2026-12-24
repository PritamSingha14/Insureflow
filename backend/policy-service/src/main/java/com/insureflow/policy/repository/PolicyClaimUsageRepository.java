package com.insureflow.policy.repository;

import com.insureflow.policy.entity.PolicyClaimUsage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Optional;

public interface PolicyClaimUsageRepository extends JpaRepository<PolicyClaimUsage, String> {

    Optional<PolicyClaimUsage> findByPolicyIdAndClaimId(String policyId, String claimId);

    @Query("SELECT COALESCE(SUM(u.approvedAmount), 0) FROM PolicyClaimUsage u WHERE u.policyId = :policyId")
    BigDecimal sumApprovedAmountByPolicyId(@Param("policyId") String policyId);
}
