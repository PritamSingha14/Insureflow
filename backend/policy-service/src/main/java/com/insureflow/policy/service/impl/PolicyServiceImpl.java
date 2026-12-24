package com.insureflow.policy.service.impl;

import com.insureflow.policy.dto.request.CreatePolicyRequest;
import com.insureflow.policy.dto.request.PolicyVerificationRequest;
import com.insureflow.policy.dto.request.RecordUsageRequest;
import com.insureflow.policy.dto.response.PagedResponse;
import com.insureflow.policy.dto.response.PolicyEligibilityResponse;
import com.insureflow.policy.dto.response.PolicyResponse;
import com.insureflow.policy.dto.response.PolicyUsageResponse;
import com.insureflow.policy.entity.Policy;
import com.insureflow.policy.entity.PolicyClaimUsage;
import com.insureflow.policy.entity.PolicyVerification;
import com.insureflow.policy.enums.IncidentType;
import com.insureflow.policy.enums.PolicyStatus;
import com.insureflow.policy.enums.PolicyType;
import com.insureflow.policy.exception.ApiException;
import com.insureflow.policy.mapper.PolicyMapper;
import com.insureflow.policy.repository.PolicyClaimUsageRepository;
import com.insureflow.policy.repository.PolicyRepository;
import com.insureflow.policy.repository.PolicyVerificationRepository;
import com.insureflow.policy.service.PolicyService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

// Implements policy lookup, 7-step claim eligibility validation, and concurrency-safe coverage deduction.
@Service
public class PolicyServiceImpl implements PolicyService {

    private static final Logger log = LoggerFactory.getLogger(PolicyServiceImpl.class);

    private final PolicyRepository policyRepository;
    private final PolicyClaimUsageRepository usageRepository;
    private final PolicyVerificationRepository verificationRepository;
    private final PolicyMapper policyMapper;

    public PolicyServiceImpl(PolicyRepository policyRepository,
                             PolicyClaimUsageRepository usageRepository,
                             PolicyVerificationRepository verificationRepository,
                             PolicyMapper policyMapper) {
        this.policyRepository = policyRepository;
        this.usageRepository = usageRepository;
        this.verificationRepository = verificationRepository;
        this.policyMapper = policyMapper;
    }

    @Override
    @Transactional
    public PolicyResponse createPolicy(CreatePolicyRequest request) {
        if (request.getExpiryDate().isBefore(request.getStartDate())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_POLICY_DATES",
                    "Policy expiry date cannot be before start date.");
        }
        String policyNumber = request.getPolicyNumber().trim().toUpperCase();
        if (policyRepository.existsByPolicyNumberIgnoreCase(policyNumber)) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_POLICY_NUMBER",
                    "A policy with this policy number already exists.");
        }

        Policy policy = new Policy();
        policy.setId(policyNumber);
        policy.setPolicyNumber(policyNumber);
        policy.setCustomerId(request.getCustomerId().trim());
        policy.setPolicyType(request.getPolicyType());
        policy.setVehicleRegistrationNumber(request.getVehicleRegistrationNumber().trim().toUpperCase());
        policy.setVehicleModel(request.getVehicleModel().trim());
        policy.setStartDate(request.getStartDate());
        policy.setExpiryDate(request.getExpiryDate());
        policy.setCoverageAmount(request.getCoverageAmount());
        policy.setStatus(PolicyStatus.ACTIVE);
        policy.setRestrictions(request.getRestrictions());

        Policy saved = policyRepository.save(policy);
        log.info("Created policy policyNumber={} customerId={}", saved.getPolicyNumber(), saved.getCustomerId());
        return policyMapper.toResponse(saved, BigDecimal.ZERO);
    }

    @Override
    @Transactional(readOnly = true)
    public PolicyResponse getPolicy(String policyIdOrNumber, String requesterId, boolean privilegedRole) {
        Policy policy = findPolicyOrThrow(policyIdOrNumber);
        // Customers can inspect only policies registered under their own customerId
        if (!privilegedRole && !policy.getCustomerId().equals(requesterId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You are not authorized to view this policy.");
        }
        BigDecimal used = usageRepository.sumApprovedAmountByPolicyId(policy.getId());
        return policyMapper.toResponse(policy, used);
    }

    @Override
    @Transactional(readOnly = true)
    public PolicyResponse getPolicyInternal(String policyIdOrNumber) {
        Policy policy = findPolicyOrThrow(policyIdOrNumber);
        BigDecimal used = usageRepository.sumApprovedAmountByPolicyId(policy.getId());
        return policyMapper.toResponse(policy, used);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<PolicyResponse> getPoliciesByCustomer(String customerId, Pageable pageable) {
        Page<Policy> page = policyRepository.findByCustomerId(customerId, pageable);
        List<PolicyResponse> content = page.getContent().stream()
                .map(p -> policyMapper.toResponse(p, usageRepository.sumApprovedAmountByPolicyId(p.getId())))
                .toList();
        return new PagedResponse<>(content, page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages(), page.isLast());
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<PolicyResponse> listAllPolicies(Pageable pageable) {
        Page<Policy> page = policyRepository.findAll(pageable);
        List<PolicyResponse> content = page.getContent().stream()
                .map(p -> policyMapper.toResponse(p, usageRepository.sumApprovedAmountByPolicyId(p.getId())))
                .toList();
        return new PagedResponse<>(content, page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages(), page.isLast());
    }

    @Override
    @Transactional
    public PolicyResponse updatePolicyStatus(String policyIdOrNumber, PolicyStatus status) {
        Policy policy = findPolicyOrThrow(policyIdOrNumber);
        policy.setStatus(status);
        Policy saved = policyRepository.save(policy);
        BigDecimal used = usageRepository.sumApprovedAmountByPolicyId(saved.getId());
        log.info("Updated policy status policyNumber={} status={}", saved.getPolicyNumber(), status);
        return policyMapper.toResponse(saved, used);
    }

    @Override
    @Transactional(readOnly = true)
    public PolicyEligibilityResponse checkEligibility(String policyIdOrNumber,
                                                      String customerId,
                                                      LocalDate incidentDate,
                                                      IncidentType incidentType,
                                                      BigDecimal requestedAmount) {
        PolicyEligibilityResponse result = new PolicyEligibilityResponse();

        // 1. Check policy exists
        Optional<Policy> optPolicy = findPolicyOptional(policyIdOrNumber);
        if (optPolicy.isEmpty()) {
            result.setEligible(false);
            result.setReasonCode("POLICY_NOT_FOUND");
            result.setMessage("The specified policy does not exist.");
            return result;
        }

        Policy policy = optPolicy.get();
        BigDecimal used = usageRepository.sumApprovedAmountByPolicyId(policy.getId());
        BigDecimal available = policy.getCoverageAmount().subtract(used).max(BigDecimal.ZERO);

        result.setPolicyId(policy.getId());
        result.setPolicyNumber(policy.getPolicyNumber());
        result.setCustomerId(policy.getCustomerId());
        result.setTotalCoverage(policy.getCoverageAmount());
        result.setUsedCoverage(used);
        result.setAvailableCoverage(available);

        // 2. Verify policy belongs to the authenticated customer
        if (!policy.getCustomerId().equals(customerId)) {
            result.setEligible(false);
            result.setReasonCode("POLICY_OWNERSHIP_MISMATCH");
            result.setMessage("This policy does not belong to the authenticated customer.");
            return result;
        }

        // 3. Verify policy is ACTIVE
        if (policy.getStatus() != PolicyStatus.ACTIVE) {
            result.setEligible(false);
            result.setReasonCode("POLICY_NOT_ACTIVE");
            result.setMessage("Policy is not active. Current status: " + policy.getStatus());
            return result;
        }

        // 4. Verify policy was valid on the incident date (not just today's date)
        if (incidentDate.isBefore(policy.getStartDate()) || incidentDate.isAfter(policy.getExpiryDate())) {
            result.setEligible(false);
            result.setReasonCode("POLICY_NOT_VALID_ON_INCIDENT_DATE");
            result.setMessage("Policy was not valid on the incident date " + incidentDate + ".");
            return result;
        }

        // 5. Verify incident type is covered by policy type
        IncidentType effectiveIncident = incidentType != null ? incidentType : IncidentType.ACCIDENT;
        if (!isIncidentCovered(policy.getPolicyType(), effectiveIncident)) {
            result.setEligible(false);
            result.setReasonCode("INCIDENT_TYPE_NOT_COVERED");
            result.setMessage("Policy type " + policy.getPolicyType() + " does not cover " + effectiveIncident + ".");
            return result;
        }

        // 6. Check policy restrictions (e.g., THIRD_PARTY_ONLY or SUSPENDED_CLAIMS)
        if (policy.getRestrictions() != null && !policy.getRestrictions().isBlank()) {
            String upper = policy.getRestrictions().toUpperCase();
            if (upper.contains("NO_CLAIMS_ALLOWED")
                    || (upper.contains("THIRD_PARTY_ONLY") && effectiveIncident != IncidentType.THIRD_PARTY_DAMAGE)) {
                result.setEligible(false);
                result.setReasonCode("POLICY_RESTRICTION_VIOLATION");
                result.setMessage("Policy restrictions prevent filing this claim: " + policy.getRestrictions());
                return result;
            }
        }

        // 7. Verify remaining available coverage can cover requested amount
        if (requestedAmount == null || requestedAmount.compareTo(BigDecimal.ZERO) <= 0
                || available.compareTo(requestedAmount) < 0) {
            result.setEligible(false);
            result.setReasonCode("INSUFFICIENT_COVERAGE");
            result.setMessage("Requested amount exceeds available policy coverage (" + available + ").");
            return result;
        }

        result.setEligible(true);
        result.setReasonCode("ELIGIBLE");
        result.setMessage("Policy passed preliminary eligibility checks.");
        return result;
    }

    @Override
    @Transactional
    public void recordVerification(String policyIdOrNumber, PolicyVerificationRequest request) {
        Policy policy = findPolicyOrThrow(policyIdOrNumber);

        // Upsert verification record per (policyId, claimId) so retries remain idempotent
        PolicyVerification verification = verificationRepository
                .findByPolicyIdAndClaimId(policy.getId(), request.getClaimId())
                .orElseGet(PolicyVerification::new);

        verification.setPolicyId(policy.getId());
        verification.setClaimId(request.getClaimId());
        verification.setOfficerId(request.getOfficerId());
        verification.setVerified(request.isVerified());
        verification.setRemarks(request.getRemarks());
        verification.setVerifiedAt(Instant.now());

        verificationRepository.save(verification);
        log.info("Recorded policy verification policyId={} claimId={} verified={}",
                policy.getId(), request.getClaimId(), request.isVerified());
    }

    @Override
    @Transactional
    public PolicyUsageResponse recordUsage(String policyIdOrNumber, RecordUsageRequest request) {
        // Lock the Policy row to serialize concurrent claim approvals against the same policy
        Policy policy = policyRepository.findByIdOrPolicyNumberForUpdate(policyIdOrNumber.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "POLICY_NOT_FOUND",
                        "Policy was not found."));

        // Idempotency guard: if usage was already recorded for this claimId, return existing record
        Optional<PolicyClaimUsage> existing = usageRepository.findByPolicyIdAndClaimId(policy.getId(), request.getClaimId());
        if (existing.isPresent()) {
            PolicyClaimUsage usage = existing.get();
            BigDecimal totalUsed = usageRepository.sumApprovedAmountByPolicyId(policy.getId());
            return toUsageResponse(usage, policy.getCoverageAmount().subtract(totalUsed).max(BigDecimal.ZERO));
        }

        BigDecimal alreadyUsed = usageRepository.sumApprovedAmountByPolicyId(policy.getId());
        BigDecimal available = policy.getCoverageAmount().subtract(alreadyUsed);
        if (available.compareTo(request.getApprovedAmount()) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INSUFFICIENT_COVERAGE",
                    "Approved amount exceeds available coverage (" + available.max(BigDecimal.ZERO) + ").");
        }

        PolicyClaimUsage usage = new PolicyClaimUsage();
        usage.setPolicyId(policy.getId());
        usage.setClaimId(request.getClaimId());
        usage.setApprovedAmount(request.getApprovedAmount());
        PolicyClaimUsage saved = usageRepository.save(usage);

        BigDecimal remaining = available.subtract(request.getApprovedAmount()).max(BigDecimal.ZERO);
        log.info("Recorded policy usage policyId={} claimId={} approvedAmount={} remaining={}",
                policy.getId(), request.getClaimId(), request.getApprovedAmount(), remaining);
        return toUsageResponse(saved, remaining);
    }

    private boolean isIncidentCovered(PolicyType policyType, IncidentType incidentType) {
        if (policyType == PolicyType.THIRD_PARTY_VEHICLE) {
            return incidentType == IncidentType.THIRD_PARTY_DAMAGE;
        }
        // Comprehensive and Zero-Depreciation vehicle policies cover all listed vehicle incident types
        return true;
    }

    private Optional<Policy> findPolicyOptional(String idOrNumber) {
        return policyRepository.findById(idOrNumber.trim())
                .or(() -> policyRepository.findByPolicyNumberIgnoreCase(idOrNumber.trim()));
    }

    private Policy findPolicyOrThrow(String idOrNumber) {
        return findPolicyOptional(idOrNumber)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "POLICY_NOT_FOUND",
                        "Policy was not found."));
    }

    private PolicyUsageResponse toUsageResponse(PolicyClaimUsage usage, BigDecimal remainingCoverage) {
        PolicyUsageResponse response = new PolicyUsageResponse();
        response.setUsageId(usage.getId());
        response.setPolicyId(usage.getPolicyId());
        response.setClaimId(usage.getClaimId());
        response.setApprovedAmount(usage.getApprovedAmount());
        response.setRemainingCoverage(remainingCoverage);
        response.setCreatedAt(usage.getCreatedAt());
        return response;
    }
}
