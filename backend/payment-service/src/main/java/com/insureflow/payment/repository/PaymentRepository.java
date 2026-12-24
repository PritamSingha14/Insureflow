package com.insureflow.payment.repository;

import com.insureflow.payment.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, String> {

    Optional<Payment> findByClaimId(String claimId);

    Optional<Payment> findByClaimNumberIgnoreCase(String claimNumber);

    Optional<Payment> findByPaymentReferenceIgnoreCase(String paymentReference);

    Optional<Payment> findByIdempotencyKey(String idempotencyKey);

    @Query(value = "SELECT NEXTVAL('payment_ref_seq')", nativeQuery = true)
    Long nextPaymentSequence();
}
