package com.insureflow.review.dto.response;

import java.util.List;

// Aggregated review view combining Claim, Policy, Documents, and Officer Decision History.
public class ReviewAggregationResponse {

    private ClaimDto claim;
    private PolicyDto policy;
    private List<DocumentDto> documents;
    private List<ReviewDecisionResponse> reviewHistory;
    private ReviewAssignmentResponse assignment;

    public ClaimDto getClaim() {
        return claim;
    }

    public void setClaim(ClaimDto claim) {
        this.claim = claim;
    }

    public PolicyDto getPolicy() {
        return policy;
    }

    public void setPolicy(PolicyDto policy) {
        this.policy = policy;
    }

    public List<DocumentDto> getDocuments() {
        return documents;
    }

    public void setDocuments(List<DocumentDto> documents) {
        this.documents = documents;
    }

    public List<ReviewDecisionResponse> getReviewHistory() {
        return reviewHistory;
    }

    public void setReviewHistory(List<ReviewDecisionResponse> reviewHistory) {
        this.reviewHistory = reviewHistory;
    }

    public ReviewAssignmentResponse getAssignment() {
        return assignment;
    }

    public void setAssignment(ReviewAssignmentResponse assignment) {
        this.assignment = assignment;
    }
}
