package com.insureflow.review.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public class PolicyDto {

    private String id;
    private String policyNumber;
    private String customerId;
    private String policyType;
    private String vehicleRegistrationNumber;
    private String vehicleModel;
    private LocalDate startDate;
    private LocalDate expiryDate;
    private BigDecimal coverageAmount;
    private BigDecimal usedCoverageAmount;
    private BigDecimal availableCoverageAmount;
    private String status;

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

    public String getPolicyType() {
        return policyType;
    }

    public void setPolicyType(String policyType) {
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
