package com.insureflow.payment.service;

import com.insureflow.payment.dto.request.CreatePaymentRequest;
import com.insureflow.payment.dto.request.ProcessPaymentRequest;
import com.insureflow.payment.dto.response.PaymentResponse;

public interface PaymentService {

    PaymentResponse createPayment(CreatePaymentRequest request);

    PaymentResponse getPaymentByClaim(String claimIdOrNumber, String requesterId, boolean privileged);

    PaymentResponse getPaymentById(String paymentIdOrRef, String requesterId, boolean privileged);

    PaymentResponse processPayment(String paymentIdOrRef, String officerId, ProcessPaymentRequest request);

    PaymentResponse retryPayment(String paymentIdOrRef, String officerId, ProcessPaymentRequest request);
}
