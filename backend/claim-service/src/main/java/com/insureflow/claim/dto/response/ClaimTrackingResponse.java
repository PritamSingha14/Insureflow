package com.insureflow.claim.dto.response;

import com.insureflow.claim.enums.OverallStatus;

import java.math.BigDecimal;

// Consolidated 4-stage customer tracking DTO matching Section 22 of the specification.
public class ClaimTrackingResponse {

    private String claimNumber;
    private OverallStatus overallStatus;
    private BigDecimal requestedAmount;
    private BigDecimal approvedAmount;
    private Stages stages;

    public static class Stages {
        private StageDetail policyVerification;
        private StageDetail documentVerification;
        private StageDetail approval;
        private PaymentStageDetail payment;

        public StageDetail getPolicyVerification() {
            return policyVerification;
        }

        public void setPolicyVerification(StageDetail policyVerification) {
            this.policyVerification = policyVerification;
        }

        public StageDetail getDocumentVerification() {
            return documentVerification;
        }

        public void setDocumentVerification(StageDetail documentVerification) {
            this.documentVerification = documentVerification;
        }

        public StageDetail getApproval() {
            return approval;
        }

        public void setApproval(StageDetail approval) {
            this.approval = approval;
        }

        public PaymentStageDetail getPayment() {
            return payment;
        }

        public void setPayment(PaymentStageDetail payment) {
            this.payment = payment;
        }
    }

    public static class StageDetail {
        private String status;
        private String remarks;

        public StageDetail() {
        }

        public StageDetail(String status, String remarks) {
            this.status = status;
            this.remarks = remarks;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }

        public String getRemarks() {
            return remarks;
        }

        public void setRemarks(String remarks) {
            this.remarks = remarks;
        }
    }

    public static class PaymentStageDetail {
        private String status;
        private String paymentReference;

        public PaymentStageDetail() {
        }

        public PaymentStageDetail(String status, String paymentReference) {
            this.status = status;
            this.paymentReference = paymentReference;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }

        public String getPaymentReference() {
            return paymentReference;
        }

        public void setPaymentReference(String paymentReference) {
            this.paymentReference = paymentReference;
        }
    }

    public String getClaimNumber() {
        return claimNumber;
    }

    public void setClaimNumber(String claimNumber) {
        this.claimNumber = claimNumber;
    }

    public OverallStatus getOverallStatus() {
        return overallStatus;
    }

    public void setOverallStatus(OverallStatus overallStatus) {
        this.overallStatus = overallStatus;
    }

    public BigDecimal getRequestedAmount() {
        return requestedAmount;
    }

    public void setRequestedAmount(BigDecimal requestedAmount) {
        this.requestedAmount = requestedAmount;
    }

    public BigDecimal getApprovedAmount() {
        return approvedAmount;
    }

    public void setApprovedAmount(BigDecimal approvedAmount) {
        this.approvedAmount = approvedAmount;
    }

    public Stages getStages() {
        return stages;
    }

    public void setStages(Stages stages) {
        this.stages = stages;
    }
}
