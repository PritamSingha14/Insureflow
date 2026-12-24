package com.insureflow.policy.dto.request;

import com.insureflow.policy.enums.PolicyStatus;
import jakarta.validation.constraints.NotNull;

public class UpdatePolicyStatusRequest {

    @NotNull(message = "Policy status is required")
    private PolicyStatus status;

    public PolicyStatus getStatus() {
        return status;
    }

    public void setStatus(PolicyStatus status) {
        this.status = status;
    }
}
