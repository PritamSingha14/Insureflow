package com.insureflow.claim.mapper;

import com.insureflow.claim.dto.response.ClaimResponse;
import com.insureflow.claim.dto.response.ClaimStatusHistoryResponse;
import com.insureflow.claim.dto.response.ClaimTrackingResponse;
import com.insureflow.claim.entity.Claim;
import com.insureflow.claim.entity.ClaimStatusHistory;
import org.springframework.stereotype.Component;

@Component
public class ClaimMapper {

    public ClaimResponse toResponse(Claim claim) {
        ClaimResponse dto = new ClaimResponse();
        dto.setId(claim.getId());
        dto.setClaimNumber(claim.getClaimNumber());
        dto.setCustomerId(claim.getCustomerId());
        dto.setPolicyId(claim.getPolicyId());
        dto.setIncidentDate(claim.getIncidentDate());
        dto.setIncidentType(claim.getIncidentType());
        dto.setIncidentDescription(claim.getIncidentDescription());
        dto.setRequestedAmount(claim.getRequestedAmount());
        dto.setApprovedAmount(claim.getApprovedAmount());
        dto.setOverallStatus(claim.getOverallStatus());
        dto.setPolicyStatus(claim.getPolicyStatus());
        dto.setDocumentStatus(claim.getDocumentStatus());
        dto.setApprovalStatus(claim.getApprovalStatus());
        dto.setPaymentStatus(claim.getPaymentStatus());
        dto.setPolicyRemarks(claim.getPolicyRemarks());
        dto.setDocumentRemarks(claim.getDocumentRemarks());
        dto.setApprovalRemarks(claim.getApprovalRemarks());
        dto.setPaymentReference(claim.getPaymentReference());
        dto.setCreatedAt(claim.getCreatedAt());
        dto.setUpdatedAt(claim.getUpdatedAt());
        return dto;
    }

    public ClaimTrackingResponse toTrackingResponse(Claim claim) {
        ClaimTrackingResponse tracking = new ClaimTrackingResponse();
        tracking.setClaimNumber(claim.getClaimNumber());
        tracking.setOverallStatus(claim.getOverallStatus());
        tracking.setRequestedAmount(claim.getRequestedAmount());
        tracking.setApprovedAmount(claim.getApprovedAmount());

        ClaimTrackingResponse.Stages stages = new ClaimTrackingResponse.Stages();
        stages.setPolicyVerification(new ClaimTrackingResponse.StageDetail(
                claim.getPolicyStatus().name(), claim.getPolicyRemarks()));
        stages.setDocumentVerification(new ClaimTrackingResponse.StageDetail(
                claim.getDocumentStatus().name(), claim.getDocumentRemarks()));
        stages.setApproval(new ClaimTrackingResponse.StageDetail(
                claim.getApprovalStatus().name(), claim.getApprovalRemarks()));
        stages.setPayment(new ClaimTrackingResponse.PaymentStageDetail(
                claim.getPaymentStatus().name(), claim.getPaymentReference()));

        tracking.setStages(stages);
        return tracking;
    }

    public ClaimStatusHistoryResponse toHistoryResponse(ClaimStatusHistory history) {
        ClaimStatusHistoryResponse dto = new ClaimStatusHistoryResponse();
        dto.setId(history.getId());
        dto.setClaimId(history.getClaimId());
        dto.setStage(history.getStage());
        dto.setOldStatus(history.getOldStatus());
        dto.setNewStatus(history.getNewStatus());
        dto.setChangedBy(history.getChangedBy());
        dto.setRemarks(history.getRemarks());
        dto.setCreatedAt(history.getCreatedAt());
        return dto;
    }
}
