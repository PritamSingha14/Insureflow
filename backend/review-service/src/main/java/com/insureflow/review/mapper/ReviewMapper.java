package com.insureflow.review.mapper;

import com.insureflow.review.dto.response.ReviewAssignmentResponse;
import com.insureflow.review.dto.response.ReviewDecisionResponse;
import com.insureflow.review.entity.ReviewAssignment;
import com.insureflow.review.entity.ReviewDecision;
import org.springframework.stereotype.Component;

@Component
public class ReviewMapper {

    public ReviewDecisionResponse toDecisionResponse(ReviewDecision entity) {
        ReviewDecisionResponse dto = new ReviewDecisionResponse();
        dto.setId(entity.getId());
        dto.setClaimId(entity.getClaimId());
        dto.setOfficerId(entity.getOfficerId());
        dto.setStage(entity.getStage());
        dto.setDecision(entity.getDecision());
        dto.setRemarks(entity.getRemarks());
        dto.setApprovedAmount(entity.getApprovedAmount());
        dto.setPaymentInitiationPending(entity.isPaymentInitiationPending());
        dto.setCreatedAt(entity.getCreatedAt());
        return dto;
    }

    public ReviewAssignmentResponse toAssignmentResponse(ReviewAssignment entity) {
        ReviewAssignmentResponse dto = new ReviewAssignmentResponse();
        dto.setId(entity.getId());
        dto.setClaimId(entity.getClaimId());
        dto.setOfficerId(entity.getOfficerId());
        dto.setAssignmentStatus(entity.getAssignmentStatus());
        dto.setAssignedAt(entity.getAssignedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
