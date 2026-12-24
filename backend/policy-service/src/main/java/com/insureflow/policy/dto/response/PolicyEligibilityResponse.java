package com.insureflow.policy.dto.response;

import java.math.BigDecimal;

public class PolicyEligibilityResponse {

    private String policyId;
    private String policyNumber;
    private String customerId;
    private boolean eligible;
    private String reasonCode;
    private String message;
    private BigDecimal totalCoverage;
    private BigDecimal usedCoverage;
    private BigDecimal availableCoverage;

    public String getPolicyId() {
        return policyId;
    }

    public void setPolicyId(String policyId) {
        this.policyId = policyId;
    }

    public String getPolicyNumber() {
        return policyNumber;
    }

    public void setPolicyNumber(String policyNumber) {
        this.policyNumber = policyNumber;
    }

    public String getCustomerId() {
        return customerId;
    }

    public void setCustomerId(String customerId) {
        this.customerId = customerId;
    }

    public boolean isEligible() {
        return eligible;
    }

    public void setEligible(boolean eligible) {
        this.eligible = eligible;
    }

    public String getReasonCode() {
        return reasonCode;
    }

    public void setReasonCode(String reasonCode) {
        this.reasonCode = reasonCode;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public BigDecimal getTotalCoverage() {
        return totalCoverage;
    }

    public void setTotalCoverage(BigDecimal totalCoverage) {
        this.totalCoverage = totalCoverage;
    }

    public BigDecimal getUsedCoverage() {
        return usedCoverage;
    }

    public void setUsedCoverage(BigDecimal usedCoverage) {
        this.usedCoverage = usedCoverage;
    }

    public BigDecimal getAvailableCoverage() {
        return availableCoverage;
    }

    public void setAvailableCoverage(BigDecimal availableCoverage) {
        this.availableCoverage = availableCoverage;
    }
}
