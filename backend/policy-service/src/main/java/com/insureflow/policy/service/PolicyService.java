package com.insureflow.policy.service;

import com.insureflow.policy.dto.request.CreatePolicyRequest;
import com.insureflow.policy.dto.request.PolicyVerificationRequest;
import com.insureflow.policy.dto.request.RecordUsageRequest;
import com.insureflow.policy.dto.response.PagedResponse;
import com.insureflow.policy.dto.response.PolicyEligibilityResponse;
import com.insureflow.policy.dto.response.PolicyResponse;
import com.insureflow.policy.dto.response.PolicyUsageResponse;
import com.insureflow.policy.enums.IncidentType;
import com.insureflow.policy.enums.PolicyStatus;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.LocalDate;

public interface PolicyService {

    PolicyResponse createPolicy(CreatePolicyRequest request);

    PolicyResponse getPolicy(String policyIdOrNumber, String requesterId, boolean privilegedRole);

    PolicyResponse getPolicyInternal(String policyIdOrNumber);

    PagedResponse<PolicyResponse> getPoliciesByCustomer(String customerId, Pageable pageable);

    PagedResponse<PolicyResponse> listAllPolicies(Pageable pageable);

    PolicyResponse updatePolicyStatus(String policyIdOrNumber, PolicyStatus status);

    PolicyEligibilityResponse checkEligibility(String policyIdOrNumber,
                                               String customerId,
                                               LocalDate incidentDate,
                                               IncidentType incidentType,
                                               BigDecimal requestedAmount);

    void recordVerification(String policyIdOrNumber, PolicyVerificationRequest request);

    PolicyUsageResponse recordUsage(String policyIdOrNumber, RecordUsageRequest request);
}
