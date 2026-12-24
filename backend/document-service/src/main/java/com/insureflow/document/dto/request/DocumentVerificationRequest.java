package com.insureflow.document.dto.request;

import com.insureflow.document.enums.VerificationStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class DocumentVerificationRequest {

    @NotBlank(message = "Officer ID is required")
    private String officerId;

    @NotNull(message = "Verification status is required")
    private VerificationStatus status;

    private String remarks;

    public String getOfficerId() {
        return officerId;
    }

    public void setOfficerId(String officerId) {
        this.officerId = officerId;
    }

    public VerificationStatus getStatus() {
        return status;
    }

    public void setStatus(VerificationStatus status) {
        this.status = status;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }
}
