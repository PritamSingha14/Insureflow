package com.insureflow.review.service;

import com.insureflow.review.dto.request.ApprovalDecisionRequest;
import com.insureflow.review.dto.request.DocumentReviewRequest;
import com.insureflow.review.dto.request.PolicyReviewRequest;
import com.insureflow.review.dto.response.ClaimDto;
import com.insureflow.review.dto.response.OfficerDashboardDto;
import com.insureflow.review.dto.response.PagedResponse;
import com.insureflow.review.dto.response.ReviewAggregationResponse;
import com.insureflow.review.dto.response.ReviewAssignmentResponse;
import com.insureflow.review.dto.response.ReviewDecisionResponse;

import java.util.List;

public interface ReviewService {

    OfficerDashboardDto getDashboardSummary();

    PagedResponse<ClaimDto> getPendingClaims(int page, int size);

    ReviewAggregationResponse getClaimReviewDetails(String claimIdOrNumber);

    ReviewDecisionResponse reviewPolicy(String claimIdOrNumber, String officerId, PolicyReviewRequest request);

    ReviewDecisionResponse reviewDocuments(String claimIdOrNumber, String officerId, DocumentReviewRequest request);

    ReviewDecisionResponse approveOrRejectClaim(String claimIdOrNumber, String officerId, ApprovalDecisionRequest request);

    ReviewDecisionResponse retryPaymentInitiation(String claimIdOrNumber, String officerId);

    List<ReviewDecisionResponse> getReviewHistory(String claimIdOrNumber);

    List<ReviewAssignmentResponse> getMyAssignments(String officerId);

    ReviewAssignmentResponse assignClaim(String claimIdOrNumber, String officerId);
}
