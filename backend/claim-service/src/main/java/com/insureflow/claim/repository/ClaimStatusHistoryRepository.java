package com.insureflow.claim.repository;

import com.insureflow.claim.entity.ClaimStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClaimStatusHistoryRepository extends JpaRepository<ClaimStatusHistory, String> {

    List<ClaimStatusHistory> findByClaimIdOrderByCreatedAtAsc(String claimId);
}
