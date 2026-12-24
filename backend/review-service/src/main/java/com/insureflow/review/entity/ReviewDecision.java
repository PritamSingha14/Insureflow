package com.insureflow.review.entity;

import com.insureflow.review.enums.ReviewDecisionType;
import com.insureflow.review.enums.ReviewStage;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

// Permanent audit log of officer verification and approval decisions.
@Entity
@Table(name = "review_decisions")
public class ReviewDecision {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "claim_id", nullable = false, length = 64)
    private String claimId;

    @Column(name = "officer_id", nullable = false, length = 64)
    private String officerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ReviewStage stage;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ReviewDecisionType decision;

    @Column(length = 500)
    private String remarks;

    @Column(name = "approved_amount", precision = 15, scale = 2)
    private BigDecimal approvedAmount;

    // Tracks if claim was approved while Payment Service was temporarily unavailable
    @Column(name = "payment_initiation_pending", nullable = false)
    private boolean paymentInitiationPending = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    public void onCreate() {
        if (this.id == null || this.id.isBlank()) {
            this.id = "DEC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        }
        this.createdAt = Instant.now();
    }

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

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
