package com.insureflow.policy.dto.response;

import com.insureflow.policy.enums.PolicyStatus;
import com.insureflow.policy.enums.PolicyType;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public class PolicyResponse {

    private String id;
    private String policyNumber;
    private String customerId;
    private PolicyType policyType;
    private String vehicleRegistrationNumber;
    private String vehicleModel;
    private LocalDate startDate;
    private LocalDate expiryDate;
    private BigDecimal coverageAmount;
    private BigDecimal usedCoverageAmount;
    private BigDecimal availableCoverageAmount;
    private PolicyStatus status;
    private String restrictions;
    private Instant createdAt;
    private Instant updatedAt;

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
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

    public PolicyType getPolicyType() {
        return policyType;
    }

    public void setPolicyType(PolicyType policyType) {
        this.policyType = policyType;
    }

    public String getVehicleRegistrationNumber() {
        return vehicleRegistrationNumber;
    }

    public void setVehicleRegistrationNumber(String vehicleRegistrationNumber) {
        this.vehicleRegistrationNumber = vehicleRegistrationNumber;
    }

    public String getVehicleModel() {
        return vehicleModel;
    }

    public void setVehicleModel(String vehicleModel) {
        this.vehicleModel = vehicleModel;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getExpiryDate() {
        return expiryDate;
    }

    public void setExpiryDate(LocalDate expiryDate) {
        this.expiryDate = expiryDate;
    }

    public BigDecimal getCoverageAmount() {
        return coverageAmount;
    }

    public void setCoverageAmount(BigDecimal coverageAmount) {
        this.coverageAmount = coverageAmount;
    }

    public BigDecimal getUsedCoverageAmount() {
        return usedCoverageAmount;
    }

    public void setUsedCoverageAmount(BigDecimal usedCoverageAmount) {
        this.usedCoverageAmount = usedCoverageAmount;
    }

    public BigDecimal getAvailableCoverageAmount() {
        return availableCoverageAmount;
    }

    public void setAvailableCoverageAmount(BigDecimal availableCoverageAmount) {
        this.availableCoverageAmount = availableCoverageAmount;
    }

    public PolicyStatus getStatus() {
        return status;
    }

    public void setStatus(PolicyStatus status) {
        this.status = status;
    }

    public String getRestrictions() {
        return restrictions;
    }

    public void setRestrictions(String restrictions) {
        this.restrictions = restrictions;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
