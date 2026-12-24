package com.insureflow.review.repository;

import com.insureflow.review.entity.ReviewAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReviewAssignmentRepository extends JpaRepository<ReviewAssignment, String> {

    Optional<ReviewAssignment> findByClaimId(String claimId);

    List<ReviewAssignment> findByOfficerIdOrderByUpdatedAtDesc(String officerId);
}
