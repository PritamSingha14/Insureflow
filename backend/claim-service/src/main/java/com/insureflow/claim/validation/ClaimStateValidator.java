package com.insureflow.claim.validation;

import com.insureflow.claim.entity.Claim;
import com.insureflow.claim.enums.ApprovalStatus;
import com.insureflow.claim.enums.DocumentStatus;
import com.insureflow.claim.enums.OverallStatus;
import com.insureflow.claim.enums.PaymentStatus;
import com.insureflow.claim.enums.PolicyStatus;
import com.insureflow.claim.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

// Enforces strict state-machine transition rules across all 4 stages of a claim.
@Component
public class ClaimStateValidator {

    public void validatePolicyTransition(Claim claim, PolicyStatus target) {
        ensureClaimNotTerminal(claim);
        if (claim.getOverallStatus() == OverallStatus.DRAFT) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Draft claims must be submitted before policy verification.");
        }
        if (claim.getPolicyStatus() != PolicyStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Policy verification has already been completed.");
        }
        if (target == PolicyStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Policy status cannot transition back to PENDING.");
        }
    }

    public void validateDocumentTransition(Claim claim, DocumentStatus target) {
        ensureClaimNotTerminal(claim);
        if (claim.getOverallStatus() == OverallStatus.DRAFT) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Draft claims must be submitted before document review.");
        }
        DocumentStatus current = claim.getDocumentStatus();
        boolean allowed = switch (current) {
            case PENDING -> target == DocumentStatus.VERIFIED
                    || target == DocumentStatus.MORE_DOCUMENTS_REQUIRED
                    || target == DocumentStatus.REJECTED;
            case MORE_DOCUMENTS_REQUIRED -> target == DocumentStatus.PENDING
                    || target == DocumentStatus.VERIFIED
                    || target == DocumentStatus.REJECTED;
            case VERIFIED, REJECTED -> false;
        };
        if (!allowed) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Invalid document status transition from " + current + " to " + target + ".");
        }
    }

    public void validateApprovalTransition(Claim claim, ApprovalStatus target, BigDecimal approvedAmount) {
        ensureClaimNotTerminal(claim);
        if (claim.getApprovalStatus() == ApprovalStatus.APPROVED || claim.getApprovalStatus() == ApprovalStatus.REJECTED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Claim has already received a final approval decision.");
        }
        if (target == ApprovalStatus.APPROVED) {
            // Both policy and document stages must be VERIFIED before approving payout
            if (claim.getPolicyStatus() != PolicyStatus.VERIFIED || claim.getDocumentStatus() != DocumentStatus.VERIFIED) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "REVIEW_STAGE_NOT_READY",
                        "Policy and document verification must both be VERIFIED before approval.");
            }
            if (approvedAmount == null || approvedAmount.compareTo(BigDecimal.ZERO) <= 0
                    || approvedAmount.compareTo(claim.getRequestedAmount()) > 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_APPROVAL_AMOUNT",
                        "Approved amount must be greater than zero and cannot exceed requested amount.");
            }
        }
    }

    public void validatePaymentTransition(Claim claim, PaymentStatus target) {
        if (claim.getApprovalStatus() != ApprovalStatus.APPROVED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Payment status cannot be updated before claim approval.");
        }
        PaymentStatus current = claim.getPaymentStatus();
        boolean allowed = switch (current) {
            case LOCKED -> target == PaymentStatus.READY;
            case READY -> target == PaymentStatus.PROCESSING || target == PaymentStatus.COMPLETED || target == PaymentStatus.FAILED;
            case PROCESSING -> target == PaymentStatus.COMPLETED || target == PaymentStatus.FAILED;
            case FAILED -> target == PaymentStatus.PROCESSING || target == PaymentStatus.COMPLETED || target == PaymentStatus.FAILED;
            case COMPLETED -> target == PaymentStatus.COMPLETED;
        };
        if (!allowed) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Invalid payment status transition from " + current + " to " + target + ".");
        }
    }

    private void ensureClaimNotTerminal(Claim claim) {
        if (claim.getOverallStatus() == OverallStatus.REJECTED || claim.getOverallStatus() == OverallStatus.SETTLED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Claim is already in terminal state: " + claim.getOverallStatus());
        }
    }
}
