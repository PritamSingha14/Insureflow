package com.insureflow.claim.dto.request;

import com.insureflow.claim.enums.IncidentType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public class CreateClaimRequest {

    @NotBlank(message = "Policy ID is required")
    private String policyId;

    @NotNull(message = "Incident date is required")
    private LocalDate incidentDate;

    private IncidentType incidentType = IncidentType.ACCIDENT;

    @NotBlank(message = "Incident description is required")
    @Size(min = 5, max = 1000, message = "Description must be between 5 and 1000 characters")
    private String incidentDescription;

    @NotNull(message = "Requested amount is required")
    @DecimalMin(value = "1.00", message = "Requested amount must be positive")
    private BigDecimal requestedAmount;

    // Allows customers to save a claim as DRAFT before uploading documents and submitting
    private boolean draft = false;

    public String getPolicyId() {
        return policyId;
    }

    public void setPolicyId(String policyId) {
        this.policyId = policyId;
    }

    public LocalDate getIncidentDate() {
        return incidentDate;
    }

    public void setIncidentDate(LocalDate incidentDate) {
        this.incidentDate = incidentDate;
    }

    public IncidentType getIncidentType() {
        return incidentType;
    }

    public void setIncidentType(IncidentType incidentType) {
        this.incidentType = incidentType;
    }

    public String getIncidentDescription() {
        return incidentDescription;
    }

    public void setIncidentDescription(String incidentDescription) {
        this.incidentDescription = incidentDescription;
    }

    public BigDecimal getRequestedAmount() {
        return requestedAmount;
    }

    public void setRequestedAmount(BigDecimal requestedAmount) {
        this.requestedAmount = requestedAmount;
    }

    public boolean isDraft() {
        return draft;
    }

    public void setDraft(boolean draft) {
        this.draft = draft;
    }
}
