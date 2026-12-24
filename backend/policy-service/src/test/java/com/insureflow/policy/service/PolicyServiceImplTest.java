package com.insureflow.policy.service;

import com.insureflow.policy.dto.request.RecordUsageRequest;
import com.insureflow.policy.dto.response.PolicyEligibilityResponse;
import com.insureflow.policy.dto.response.PolicyUsageResponse;
import com.insureflow.policy.entity.Policy;
import com.insureflow.policy.entity.PolicyClaimUsage;
import com.insureflow.policy.enums.IncidentType;
import com.insureflow.policy.enums.PolicyStatus;
import com.insureflow.policy.enums.PolicyType;
import com.insureflow.policy.exception.ApiException;
import com.insureflow.policy.mapper.PolicyMapper;
import com.insureflow.policy.repository.PolicyClaimUsageRepository;
import com.insureflow.policy.repository.PolicyRepository;
import com.insureflow.policy.repository.PolicyVerificationRepository;
import com.insureflow.policy.service.impl.PolicyServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PolicyServiceImplTest {

    @Mock
    private PolicyRepository policyRepository;
    @Mock
    private PolicyClaimUsageRepository usageRepository;
    @Mock
    private PolicyVerificationRepository verificationRepository;

    private PolicyServiceImpl policyService;
    private Policy rahulPolicy;

    @BeforeEach
    void setUp() {
        policyService = new PolicyServiceImpl(
                policyRepository, usageRepository, verificationRepository, new PolicyMapper());

        rahulPolicy = new Policy();
        rahulPolicy.setId("POL1001");
        rahulPolicy.setPolicyNumber("POL1001");
        rahulPolicy.setCustomerId("USR101");
        rahulPolicy.setPolicyType(PolicyType.COMPREHENSIVE_VEHICLE);
        rahulPolicy.setStartDate(LocalDate.of(2026, 1, 1));
        rahulPolicy.setExpiryDate(LocalDate.of(2027, 1, 1));
        rahulPolicy.setCoverageAmount(new BigDecimal("500000.00"));
        rahulPolicy.setStatus(PolicyStatus.ACTIVE);
    }

    @Test
    void rahulPolicyPassesEligibilityWith400kAvailable() {
        when(policyRepository.findById("POL1001")).thenReturn(Optional.of(rahulPolicy));
        when(usageRepository.sumApprovedAmountByPolicyId("POL1001")).thenReturn(new BigDecimal("100000.00"));

        PolicyEligibilityResponse res = policyService.checkEligibility(
                "POL1001", "USR101", LocalDate.of(2026, 12, 1), IncidentType.ACCIDENT, new BigDecimal("60000.00"));

        assertTrue(res.isEligible());
        assertEquals("ELIGIBLE", res.getReasonCode());
        assertEquals(new BigDecimal("400000.00"), res.getAvailableCoverage());
    }

    @Test
    void rejectsWhenPolicyBelongsToDifferentCustomer() {
        when(policyRepository.findById("POL1001")).thenReturn(Optional.of(rahulPolicy));
        when(usageRepository.sumApprovedAmountByPolicyId("POL1001")).thenReturn(BigDecimal.ZERO);

        PolicyEligibilityResponse res = policyService.checkEligibility(
                "POL1001", "USR999", LocalDate.of(2026, 12, 1), IncidentType.ACCIDENT, new BigDecimal("60000.00"));

        assertFalse(res.isEligible());
        assertEquals("POLICY_OWNERSHIP_MISMATCH", res.getReasonCode());
    }

    @Test
    void rejectsWhenIncidentDateIsOutsidePolicyValidity() {
        when(policyRepository.findById("POL1001")).thenReturn(Optional.of(rahulPolicy));
        when(usageRepository.sumApprovedAmountByPolicyId("POL1001")).thenReturn(BigDecimal.ZERO);

        PolicyEligibilityResponse res = policyService.checkEligibility(
                "POL1001", "USR101", LocalDate.of(2025, 11, 1), IncidentType.ACCIDENT, new BigDecimal("60000.00"));

        assertFalse(res.isEligible());
        assertEquals("POLICY_NOT_VALID_ON_INCIDENT_DATE", res.getReasonCode());
    }

    @Test
    void recordUsageIsIdempotentForSameClaimId() {
        PolicyClaimUsage existing = new PolicyClaimUsage();
        existing.setId("USG-1");
        existing.setPolicyId("POL1001");
        existing.setClaimId("CLM-2026-000001");
        existing.setApprovedAmount(new BigDecimal("50000.00"));

        when(policyRepository.findByIdOrPolicyNumberForUpdate("POL1001")).thenReturn(Optional.of(rahulPolicy));
        when(usageRepository.findByPolicyIdAndClaimId("POL1001", "CLM-2026-000001")).thenReturn(Optional.of(existing));
        when(usageRepository.sumApprovedAmountByPolicyId("POL1001")).thenReturn(new BigDecimal("150000.00"));

        RecordUsageRequest req = new RecordUsageRequest();
        req.setClaimId("CLM-2026-000001");
        req.setApprovedAmount(new BigDecimal("50000.00"));

        PolicyUsageResponse res = policyService.recordUsage("POL1001", req);

        assertEquals("USG-1", res.getUsageId());
        assertEquals(new BigDecimal("350000.00"), res.getRemainingCoverage());
        verify(usageRepository, never()).save(any());
    }

    @Test
    void recordUsageRejectsExceedingCoverage() {
        when(policyRepository.findByIdOrPolicyNumberForUpdate("POL1001")).thenReturn(Optional.of(rahulPolicy));
        when(usageRepository.findByPolicyIdAndClaimId("POL1001", "CLM-BIG")).thenReturn(Optional.empty());
        when(usageRepository.sumApprovedAmountByPolicyId("POL1001")).thenReturn(new BigDecimal("450000.00"));

        RecordUsageRequest req = new RecordUsageRequest();
        req.setClaimId("CLM-BIG");
        req.setApprovedAmount(new BigDecimal("60000.00"));

        ApiException ex = assertThrows(ApiException.class, () -> policyService.recordUsage("POL1001", req));
        assertEquals("INSUFFICIENT_COVERAGE", ex.getErrorCode());
    }
}
