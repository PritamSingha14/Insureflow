package com.insureflow.review.client;

import com.insureflow.review.dto.response.PaymentDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.Map;

@FeignClient(name = "PAYMENT-SERVICE", configuration = FeignClientConfig.class)
public interface PaymentServiceClient {

    @PostMapping("/internal/payments")
    PaymentDto createPayment(@RequestBody Map<String, Object> body);
}
