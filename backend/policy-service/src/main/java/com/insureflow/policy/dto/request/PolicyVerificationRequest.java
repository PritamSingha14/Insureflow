package com.insureflow.policy.dto.request;

import jakarta.validation.constraints.NotBlank;

public class PolicyVerificationRequest {

    @NotBlank(message = "Claim ID is required")
    private String claimId;

    @NotBlank(message = "Officer ID is required")
    private String officerId;

    private boolean verified;

    private String remarks;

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

    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }
}
