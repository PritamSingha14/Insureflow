package com.insureflow.policy.repository;

import com.insureflow.policy.entity.PolicyVerification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PolicyVerificationRepository extends JpaRepository<PolicyVerification, String> {

    Optional<PolicyVerification> findByPolicyIdAndClaimId(String policyId, String claimId);
}
