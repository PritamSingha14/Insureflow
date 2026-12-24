package com.insureflow.claim.dto.request;

import com.insureflow.claim.enums.ClaimStage;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class StageStatusUpdateRequest {

    @NotNull(message = "Stage is required")
    private ClaimStage stage;

    @NotBlank(message = "New status is required")
    private String newStatus;

    @NotBlank(message = "ChangedBy user ID is required")
    private String changedBy;

    private String remarks;

    public ClaimStage getStage() {
        return stage;
    }

    public void setStage(ClaimStage stage) {
        this.stage = stage;
    }

    public String getNewStatus() {
        return newStatus;
    }

    public void setNewStatus(String newStatus) {
        this.newStatus = newStatus;
    }

    public String getChangedBy() {
        return changedBy;
    }

    public void setChangedBy(String changedBy) {
        this.changedBy = changedBy;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }
}
