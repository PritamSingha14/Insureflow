package com.insureflow.payment.service.impl;

import com.insureflow.payment.client.ClaimServiceClient;
import com.insureflow.payment.dto.request.CreatePaymentRequest;
import com.insureflow.payment.dto.request.ProcessPaymentRequest;
import com.insureflow.payment.dto.response.PaymentResponse;
import com.insureflow.payment.entity.Payment;
import com.insureflow.payment.entity.PaymentAttempt;
import com.insureflow.payment.enums.PaymentStatus;
import com.insureflow.payment.exception.ApiException;
import com.insureflow.payment.mapper.PaymentMapper;
import com.insureflow.payment.repository.PaymentAttemptRepository;
import com.insureflow.payment.repository.PaymentRepository;
import com.insureflow.payment.service.PaymentService;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.Year;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

// Handles idempotent simulated payment creation, processing, failure recording, and safe retries.
@Service
public class PaymentServiceImpl implements PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentServiceImpl.class);

    private final PaymentRepository paymentRepository;
    private final PaymentAttemptRepository attemptRepository;
    private final ClaimServiceClient claimServiceClient;
    private final PaymentMapper paymentMapper;

    public PaymentServiceImpl(PaymentRepository paymentRepository,
                              PaymentAttemptRepository attemptRepository,
                              ClaimServiceClient claimServiceClient,
                              PaymentMapper paymentMapper) {
        this.paymentRepository = paymentRepository;
        this.attemptRepository = attemptRepository;
        this.claimServiceClient = claimServiceClient;
        this.paymentMapper = paymentMapper;
    }

    @Override
    @Transactional
    public PaymentResponse createPayment(CreatePaymentRequest request) {
        String idempotencyKey = (request.getIdempotencyKey() != null && !request.getIdempotencyKey().isBlank())
                ? request.getIdempotencyKey().trim()
                : "PAY-INIT-" + request.getClaimId().trim();

        // Idempotency checks: return existing payment if same key or same claimId already exists
        Optional<Payment> existingByKey = paymentRepository.findByIdempotencyKey(idempotencyKey);
        if (existingByKey.isPresent()) {
            Payment p = existingByKey.get();
            return paymentMapper.toResponse(p, attemptRepository.findByPaymentIdOrderByAttemptNumberAsc(p.getId()));
        }
        Optional<Payment> existingByClaim = paymentRepository.findByClaimId(request.getClaimId().trim());
        if (existingByClaim.isPresent()) {
            Payment p = existingByClaim.get();
            return paymentMapper.toResponse(p, attemptRepository.findByPaymentIdOrderByAttemptNumberAsc(p.getId()));
        }

        Long seq = paymentRepository.nextPaymentSequence();
        String paymentRef = String.format("PAY-%d-%06d", Year.now().getValue(), seq);

        Payment payment = new Payment();
        payment.setClaimId(request.getClaimId().trim());
        payment.setClaimNumber(request.getClaimNumber());
        payment.setCustomerId(request.getCustomerId().trim());
        payment.setPaymentReference(paymentRef);
        payment.setApprovedAmount(request.getApprovedAmount());
        payment.setCurrency(request.getCurrency() != null ? request.getCurrency().trim().toUpperCase() : "INR");
        payment.setPaymentStatus(PaymentStatus.READY);
        payment.setIdempotencyKey(idempotencyKey);

        Payment saved = paymentRepository.save(payment);
        log.info("Created payment reference={} claimId={} amount={}",
                saved.getPaymentReference(), saved.getClaimId(), saved.getApprovedAmount());
        return paymentMapper.toResponse(saved, List.of());
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentResponse getPaymentByClaim(String claimIdOrNumber, String requesterId, boolean privileged) {
        Payment payment = paymentRepository.findByClaimId(claimIdOrNumber.trim())
                .or(() -> paymentRepository.findByClaimNumberIgnoreCase(claimIdOrNumber.trim()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PAYMENT_NOT_FOUND",
                        "No payment found for this claim."));

        if (!privileged && !payment.getCustomerId().equals(requesterId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You are not authorized to view this payment.");
        }
        return paymentMapper.toResponse(payment, attemptRepository.findByPaymentIdOrderByAttemptNumberAsc(payment.getId()));
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentResponse getPaymentById(String paymentIdOrRef, String requesterId, boolean privileged) {
        Payment payment = findPaymentOrThrow(paymentIdOrRef);
        if (!privileged && !payment.getCustomerId().equals(requesterId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You are not authorized to view this payment.");
        }
        return paymentMapper.toResponse(payment, attemptRepository.findByPaymentIdOrderByAttemptNumberAsc(payment.getId()));
    }

    @Override
    @Transactional
    public PaymentResponse processPayment(String paymentIdOrRef, String officerId, ProcessPaymentRequest request) {
        Payment payment = findPaymentOrThrow(paymentIdOrRef);

        if (payment.getPaymentStatus() == PaymentStatus.COMPLETED) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_ALREADY_PROCESSED",
                    "This payment has already been completed.");
        }
        if (payment.getPaymentStatus() == PaymentStatus.FAILED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PAYMENT_RETRY_REQUIRED",
                    "Payment previously failed. Use the retry endpoint to re-attempt processing.");
        }
        if (payment.getPaymentStatus() == PaymentStatus.PROCESSING) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_IN_PROGRESS",
                    "Payment processing is already in progress.");
        }

        return executeSimulatedPayment(payment, officerId, request);
    }

    @Override
    @Transactional
    public PaymentResponse retryPayment(String paymentIdOrRef, String officerId, ProcessPaymentRequest request) {
        Payment payment = findPaymentOrThrow(paymentIdOrRef);

        // If payment already succeeded locally but Claim Service sync failed earlier, only retry sync
        if (payment.getPaymentStatus() == PaymentStatus.COMPLETED) {
            if (payment.isClaimSyncPending()) {
                syncClaimStatus(payment, officerId, "Payment synced after temporary Claim Service outage.");
                payment = paymentRepository.save(payment);
                return paymentMapper.toResponse(payment,
                        attemptRepository.findByPaymentIdOrderByAttemptNumberAsc(payment.getId()));
            }
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_ALREADY_PROCESSED",
                    "Payment is already completed and settled.");
        }

        if (payment.getPaymentStatus() != PaymentStatus.FAILED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PAYMENT_STATE",
                    "Only FAILED payments can be retried.");
        }

        return executeSimulatedPayment(payment, officerId, request);
    }

    private PaymentResponse executeSimulatedPayment(Payment payment, String officerId, ProcessPaymentRequest request) {
        // 1. Mark PROCESSING first before running simulation
        payment.setPaymentStatus(PaymentStatus.PROCESSING);
        paymentRepository.save(payment);

        int attemptNumber = attemptRepository.countByPaymentId(payment.getId()) + 1;
        boolean simulateFailure = request != null && request.isSimulateFailure();

        PaymentAttempt attempt = new PaymentAttempt();
        attempt.setPaymentId(payment.getId());
        attempt.setAttemptNumber(attemptNumber);

        // 2. Execute simulated payout and save terminal attempt result BEFORE claiming settlement
        if (simulateFailure) {
            String reason = (request.getFailureReason() != null && !request.getFailureReason().isBlank())
                    ? request.getFailureReason().trim()
                    : "Simulated bank gateway timeout.";
            attempt.setStatus(PaymentStatus.FAILED);
            attempt.setFailureReason(reason);
            attemptRepository.save(attempt);

            payment.setPaymentStatus(PaymentStatus.FAILED);
            Payment savedFailed = paymentRepository.save(payment);
            syncClaimStatus(savedFailed, officerId, "Payment attempt failed: " + reason);
            paymentRepository.save(savedFailed);
            return paymentMapper.toResponse(savedFailed,
                    attemptRepository.findByPaymentIdOrderByAttemptNumberAsc(savedFailed.getId()));
        }

        attempt.setStatus(PaymentStatus.COMPLETED);
        attemptRepository.save(attempt);

        payment.setPaymentStatus(PaymentStatus.COMPLETED);
        payment.setProcessedAt(Instant.now());
        Payment savedCompleted = paymentRepository.save(payment);

        // 3. Notify Claim Service; if Claim Service is down, preserve COMPLETED status + claimSyncPending=true
        syncClaimStatus(savedCompleted, officerId, "Simulated payment settled successfully.");
        savedCompleted = paymentRepository.save(savedCompleted);

        log.info("Completed simulated payment reference={} claimId={} attempt={}",
                savedCompleted.getPaymentReference(), savedCompleted.getClaimId(), attemptNumber);
        return paymentMapper.toResponse(savedCompleted,
                attemptRepository.findByPaymentIdOrderByAttemptNumberAsc(savedCompleted.getId()));
    }

    private void syncClaimStatus(Payment payment, String updatedBy, String remarks) {
        try {
            Map<String, Object> body = new HashMap<>();
            body.put("paymentStatus", payment.getPaymentStatus().name());
            body.put("paymentReference", payment.getPaymentReference());
            body.put("updatedBy", updatedBy);
            body.put("remarks", remarks);
            claimServiceClient.updatePaymentStatus(payment.getClaimId(), body);
            payment.setClaimSyncPending(false);
        } catch (FeignException ex) {
            log.warn("Could not sync payment status to Claim Service for claimId={}; preserving local payment status={}",
                    payment.getClaimId(), payment.getPaymentStatus(), ex);
            payment.setClaimSyncPending(true);
        }
    }

    private Payment findPaymentOrThrow(String paymentIdOrRef) {
        return paymentRepository.findById(paymentIdOrRef.trim())
                .or(() -> paymentRepository.findByPaymentReferenceIgnoreCase(paymentIdOrRef.trim()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PAYMENT_NOT_FOUND",
                        "Payment was not found."));
    }
}
