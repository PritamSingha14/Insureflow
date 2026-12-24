package com.insureflow.payment.mapper;

import com.insureflow.payment.dto.response.PaymentAttemptResponse;
import com.insureflow.payment.dto.response.PaymentResponse;
import com.insureflow.payment.entity.Payment;
import com.insureflow.payment.entity.PaymentAttempt;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class PaymentMapper {

    public PaymentResponse toResponse(Payment payment, List<PaymentAttempt> attempts) {
        PaymentResponse dto = new PaymentResponse();
        dto.setId(payment.getId());
        dto.setPaymentReference(payment.getPaymentReference());
        dto.setClaimId(payment.getClaimId());
        dto.setClaimNumber(payment.getClaimNumber());
        dto.setCustomerId(payment.getCustomerId());
        dto.setApprovedAmount(payment.getApprovedAmount());
        dto.setCurrency(payment.getCurrency());
        dto.setPaymentStatus(payment.getPaymentStatus());
        dto.setClaimSyncPending(payment.isClaimSyncPending());
        dto.setCreatedAt(payment.getCreatedAt());
        dto.setProcessedAt(payment.getProcessedAt());
        dto.setAttempts(attempts.stream().map(this::toAttemptResponse).toList());
        return dto;
    }

    public PaymentAttemptResponse toAttemptResponse(PaymentAttempt attempt) {
        PaymentAttemptResponse dto = new PaymentAttemptResponse();
        dto.setId(attempt.getId());
        dto.setAttemptNumber(attempt.getAttemptNumber());
        dto.setStatus(attempt.getStatus());
        dto.setFailureReason(attempt.getFailureReason());
        dto.setAttemptedAt(attempt.getAttemptedAt());
        return dto;
    }
}
