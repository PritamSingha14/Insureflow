package com.insureflow.review.dto.request;

import com.insureflow.review.enums.ReviewDecisionType;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public class ApprovalDecisionRequest {

    @NotNull(message = "Decision is required (APPROVED or REJECTED)")
    private ReviewDecisionType decision;

    private BigDecimal approvedAmount;

    private String remarks;

    public ReviewDecisionType getDecision() {
        return decision;
    }

    public void setDecision(ReviewDecisionType decision) {
        this.decision = decision;
    }

    public BigDecimal getApprovedAmount() {
        return approvedAmount;
    }

    public void setApprovedAmount(BigDecimal approvedAmount) {
        this.approvedAmount = approvedAmount;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }
}
