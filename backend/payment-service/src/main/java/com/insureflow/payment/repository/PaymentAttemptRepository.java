package com.insureflow.payment.repository;

import com.insureflow.payment.entity.PaymentAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentAttemptRepository extends JpaRepository<PaymentAttempt, String> {

    List<PaymentAttempt> findByPaymentIdOrderByAttemptNumberAsc(String paymentId);

    int countByPaymentId(String paymentId);
}
