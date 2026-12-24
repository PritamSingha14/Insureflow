package com.insureflow.document.client;

import com.insureflow.document.dto.response.ClaimInfoDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "CLAIM-SERVICE", configuration = FeignClientConfig.class)
public interface ClaimServiceClient {

    @GetMapping("/internal/claims/{claimId}")
    ClaimInfoDto getClaimInternal(@PathVariable("claimId") String claimId);

    @PostMapping("/internal/claims/{claimId}/documents-uploaded")
    ClaimInfoDto notifyDocumentsUploaded(
            @PathVariable("claimId") String claimId,
            @RequestParam("customerId") String customerId);
}
