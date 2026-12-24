package com.insureflow.review.repository;

import com.insureflow.review.entity.ReviewDecision;
import com.insureflow.review.enums.ReviewDecisionType;
import com.insureflow.review.enums.ReviewStage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReviewDecisionRepository extends JpaRepository<ReviewDecision, String> {

    List<ReviewDecision> findByClaimIdOrderByCreatedAtAsc(String claimId);

    Optional<ReviewDecision> findTopByClaimIdAndStageAndDecisionOrderByCreatedAtDesc(
            String claimId, ReviewStage stage, ReviewDecisionType decision);
}
