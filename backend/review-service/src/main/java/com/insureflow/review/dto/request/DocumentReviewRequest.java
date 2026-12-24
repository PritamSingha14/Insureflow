package com.insureflow.review.dto.request;

import com.insureflow.review.enums.ReviewDecisionType;
import jakarta.validation.constraints.NotNull;

public class DocumentReviewRequest {

    @NotNull(message = "Decision is required (VERIFIED, MORE_DOCUMENTS_REQUIRED, or REJECTED)")
    private ReviewDecisionType decision;

    private String remarks;

    public ReviewDecisionType getDecision() {
        return decision;
    }

    public void setDecision(ReviewDecisionType decision) {
        this.decision = decision;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }
}
