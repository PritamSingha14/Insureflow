package com.insureflow.review.client;

import com.insureflow.review.dto.response.PolicyDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.Map;

@FeignClient(name = "POLICY-SERVICE", configuration = FeignClientConfig.class)
public interface PolicyServiceClient {

    @GetMapping("/internal/policies/{policyId}")
    PolicyDto getPolicyInternal(@PathVariable("policyId") String policyId);

    @PostMapping("/internal/policies/{policyId}/verification")
    Map<String, String> recordVerification(@PathVariable("policyId") String policyId, @RequestBody Map<String, Object> body);

    @PostMapping("/internal/policies/{policyId}/usage")
    Map<String, Object> recordUsage(@PathVariable("policyId") String policyId, @RequestBody Map<String, Object> body);
}
