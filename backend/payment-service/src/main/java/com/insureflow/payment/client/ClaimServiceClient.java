package com.insureflow.payment.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.Map;

@FeignClient(name = "CLAIM-SERVICE", configuration = FeignClientConfig.class)
public interface ClaimServiceClient {

    @PutMapping("/internal/claims/{claimId}/payment-status")
    Map<String, Object> updatePaymentStatus(@PathVariable("claimId") String claimId,
                                            @RequestBody Map<String, Object> body);
}
