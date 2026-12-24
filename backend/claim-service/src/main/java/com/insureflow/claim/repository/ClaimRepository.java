package com.insureflow.claim.repository;

import com.insureflow.claim.entity.Claim;
import com.insureflow.claim.enums.ApprovalStatus;
import com.insureflow.claim.enums.DocumentStatus;
import com.insureflow.claim.enums.OverallStatus;
import com.insureflow.claim.enums.PolicyStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ClaimRepository extends JpaRepository<Claim, String> {

    Optional<Claim> findByClaimNumberIgnoreCase(String claimNumber);

    Page<Claim> findByCustomerId(String customerId, Pageable pageable);

    Page<Claim> findByOverallStatusIn(List<OverallStatus> statuses, Pageable pageable);

    long countByOverallStatusIn(List<OverallStatus> statuses);

    long countByPolicyStatusAndOverallStatusNotIn(PolicyStatus policyStatus, List<OverallStatus> excluded);

    long countByDocumentStatusInAndOverallStatusNotIn(List<DocumentStatus> documentStatuses, List<OverallStatus> excluded);

    long countByApprovalStatusInAndOverallStatusNotIn(List<ApprovalStatus> approvalStatuses, List<OverallStatus> excluded);

    // Cross-compatible sequence fetch for PostgreSQL and H2 PostgreSQL mode
    @Query(value = "SELECT NEXTVAL('claim_number_seq')", nativeQuery = true)
    Long nextClaimSequence();
}
