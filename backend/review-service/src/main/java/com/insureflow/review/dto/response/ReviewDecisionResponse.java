package com.insureflow.review.dto.response;

import com.insureflow.review.enums.ReviewDecisionType;
import com.insureflow.review.enums.ReviewStage;

import java.math.BigDecimal;
import java.time.Instant;

public class ReviewDecisionResponse {

    private String id;
    private String claimId;
    private String officerId;
    private ReviewStage stage;
    private ReviewDecisionType decision;
    private String remarks;
    private BigDecimal approvedAmount;
    private boolean paymentInitiationPending;
    private PaymentDto payment;
    private Instant createdAt;

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getClaimId() {
        return claimId;
    }

    public void setClaimId(String claimId) {
        this.claimId = claimId;
    }

    public String getOfficerId() {
        return officerId;
    }

    public void setOfficerId(String officerId) {
        this.officerId = officerId;
    }

    public ReviewStage getStage() {
        return stage;
    }

    public void setStage(ReviewStage stage) {
        this.stage = stage;
    }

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

    public BigDecimal getApprovedAmount() {
        return approvedAmount;
    }

    public void setApprovedAmount(BigDecimal approvedAmount) {
        this.approvedAmount = approvedAmount;
    }

    public boolean isPaymentInitiationPending() {
        return paymentInitiationPending;
    }

    public void setPaymentInitiationPending(boolean paymentInitiationPending) {
        this.paymentInitiationPending = paymentInitiationPending;
    }

    public PaymentDto getPayment() {
        return payment;
    }

    public void setPayment(PaymentDto payment) {
        this.payment = payment;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
