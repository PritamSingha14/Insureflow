package com.insureflow.payment.controller;

import com.insureflow.payment.dto.request.ProcessPaymentRequest;
import com.insureflow.payment.dto.response.PaymentResponse;
import com.insureflow.payment.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/claim/{claimId}")
    public ResponseEntity<PaymentResponse> getPaymentByClaim(@PathVariable String claimId,
                                                             Authentication authentication) {
        boolean privileged = hasPrivilegedRole(authentication);
        return ResponseEntity.ok(paymentService.getPaymentByClaim(claimId, authentication.getName(), privileged));
    }

    @GetMapping("/{paymentId}")
    public ResponseEntity<PaymentResponse> getPayment(@PathVariable String paymentId,
                                                      Authentication authentication) {
        boolean privileged = hasPrivilegedRole(authentication);
        return ResponseEntity.ok(paymentService.getPaymentById(paymentId, authentication.getName(), privileged));
    }

    @PostMapping("/{paymentId}/process")
    @PreAuthorize("hasAnyRole('REVIEW_OFFICER', 'ADMIN')")
    public ResponseEntity<PaymentResponse> processPayment(@PathVariable String paymentId,
                                                          @RequestBody(required = false) ProcessPaymentRequest request,
                                                          Authentication authentication) {
        return ResponseEntity.ok(paymentService.processPayment(paymentId, authentication.getName(), request));
    }

    @PostMapping("/{paymentId}/retry")
    @PreAuthorize("hasAnyRole('REVIEW_OFFICER', 'ADMIN')")
    public ResponseEntity<PaymentResponse> retryPayment(@PathVariable String paymentId,
                                                        @RequestBody(required = false) ProcessPaymentRequest request,
                                                        Authentication authentication) {
        return ResponseEntity.ok(paymentService.retryPayment(paymentId, authentication.getName(), request));
    }

    private boolean hasPrivilegedRole(Authentication auth) {
        return auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_REVIEW_OFFICER".equals(a.getAuthority())
                        || "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
