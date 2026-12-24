package com.insureflow.claim.validation;

import com.insureflow.claim.entity.Claim;
import com.insureflow.claim.enums.ApprovalStatus;
import com.insureflow.claim.enums.DocumentStatus;
import com.insureflow.claim.enums.OverallStatus;
import com.insureflow.claim.enums.PaymentStatus;
import com.insureflow.claim.enums.PolicyStatus;
import com.insureflow.claim.exception.ApiException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ClaimStateValidatorTest {

    private ClaimStateValidator validator;
    private Claim claim;

    @BeforeEach
    void setUp() {
        validator = new ClaimStateValidator();
        claim = new Claim();
        claim.setOverallStatus(OverallStatus.SUBMITTED);
        claim.setPolicyStatus(PolicyStatus.PENDING);
        claim.setDocumentStatus(DocumentStatus.PENDING);
        claim.setApprovalStatus(ApprovalStatus.PENDING);
        claim.setPaymentStatus(PaymentStatus.LOCKED);
        claim.setRequestedAmount(new BigDecimal("60000.00"));
    }

    @Test
    void cannotApproveBeforePolicyAndDocumentsAreVerified() {
        ApiException ex = assertThrows(ApiException.class,
                () -> validator.validateApprovalTransition(claim, ApprovalStatus.APPROVED, new BigDecimal("50000.00")));
        assertEquals("REVIEW_STAGE_NOT_READY", ex.getErrorCode());
    }

    @Test
    void allowsApprovalWhenPolicyAndDocumentsVerifiedAndAmountValid() {
        claim.setPolicyStatus(PolicyStatus.VERIFIED);
        claim.setDocumentStatus(DocumentStatus.VERIFIED);

        assertDoesNotThrow(() -> validator.validateApprovalTransition(
                claim, ApprovalStatus.APPROVED, new BigDecimal("50000.00")));
    }

    @Test
    void cannotApproveAmountExceedingRequestedAmount() {
        claim.setPolicyStatus(PolicyStatus.VERIFIED);
        claim.setDocumentStatus(DocumentStatus.VERIFIED);

        ApiException ex = assertThrows(ApiException.class,
                () -> validator.validateApprovalTransition(claim, ApprovalStatus.APPROVED, new BigDecimal("70000.00")));
        assertEquals("INVALID_APPROVAL_AMOUNT", ex.getErrorCode());
    }

    @Test
    void cannotSkipPaymentLockedToCompletedDirectly() {
        claim.setApprovalStatus(ApprovalStatus.APPROVED);
        ApiException ex = assertThrows(ApiException.class,
                () -> validator.validatePaymentTransition(claim, PaymentStatus.COMPLETED));
        assertEquals("INVALID_CLAIM_STATE", ex.getErrorCode());
    }
}
