package com.insureflow.policy.mapper;

import com.insureflow.policy.dto.response.PolicyResponse;
import com.insureflow.policy.entity.Policy;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class PolicyMapper {

    public PolicyResponse toResponse(Policy policy, BigDecimal usedAmount) {
        BigDecimal used = usedAmount != null ? usedAmount : BigDecimal.ZERO;
        BigDecimal available = policy.getCoverageAmount().subtract(used).max(BigDecimal.ZERO);

        PolicyResponse dto = new PolicyResponse();
        dto.setId(policy.getId());
        dto.setPolicyNumber(policy.getPolicyNumber());
        dto.setCustomerId(policy.getCustomerId());
        dto.setPolicyType(policy.getPolicyType());
        dto.setVehicleRegistrationNumber(policy.getVehicleRegistrationNumber());
        dto.setVehicleModel(policy.getVehicleModel());
        dto.setStartDate(policy.getStartDate());
        dto.setExpiryDate(policy.getExpiryDate());
        dto.setCoverageAmount(policy.getCoverageAmount());
        dto.setUsedCoverageAmount(used);
        dto.setAvailableCoverageAmount(available);
        dto.setStatus(policy.getStatus());
        dto.setRestrictions(policy.getRestrictions());
        dto.setCreatedAt(policy.getCreatedAt());
        dto.setUpdatedAt(policy.getUpdatedAt());
        return dto;
    }
}
