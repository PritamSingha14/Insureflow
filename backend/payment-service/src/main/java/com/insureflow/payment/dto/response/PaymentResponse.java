package com.insureflow.payment.dto.response;

import com.insureflow.payment.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public class PaymentResponse {

    private String id;
    private String paymentReference;
    private String claimId;
    private String claimNumber;
    private String customerId;
    private BigDecimal approvedAmount;
    private String currency;
    private PaymentStatus paymentStatus;
    private boolean claimSyncPending;
    private Instant createdAt;
    private Instant processedAt;
    private List<PaymentAttemptResponse> attempts;

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getPaymentReference() {
        return paymentReference;
    }

    public void setPaymentReference(String paymentReference) {
        this.paymentReference = paymentReference;
    }

    public String getClaimId() {
        return claimId;
    }

    public void setClaimId(String claimId) {
        this.claimId = claimId;
    }

    public String getClaimNumber() {
        return claimNumber;
    }

    public void setClaimNumber(String claimNumber) {
        this.claimNumber = claimNumber;
    }

    public String getCustomerId() {
        return customerId;
    }

    public void setCustomerId(String customerId) {
        this.customerId = customerId;
    }

    public BigDecimal getApprovedAmount() {
        return approvedAmount;
    }

    public void setApprovedAmount(BigDecimal approvedAmount) {
        this.approvedAmount = approvedAmount;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public PaymentStatus getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(PaymentStatus paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public boolean isClaimSyncPending() {
        return claimSyncPending;
    }

    public void setClaimSyncPending(boolean claimSyncPending) {
        this.claimSyncPending = claimSyncPending;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getProcessedAt() {
        return processedAt;
    }

    public void setProcessedAt(Instant processedAt) {
        this.processedAt = processedAt;
    }

    public List<PaymentAttemptResponse> getAttempts() {
        return attempts;
    }

    public void setAttempts(List<PaymentAttemptResponse> attempts) {
        this.attempts = attempts;
    }
}
