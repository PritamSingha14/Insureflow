package com.insureflow.review.client;

import com.insureflow.review.dto.response.ClaimDto;
import com.insureflow.review.dto.response.OfficerDashboardDto;
import com.insureflow.review.dto.response.PagedResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.Map;

@FeignClient(name = "CLAIM-SERVICE", configuration = FeignClientConfig.class)
public interface ClaimServiceClient {

    @GetMapping("/internal/claims/{claimId}")
    ClaimDto getClaimInternal(@PathVariable("claimId") String claimId);

    @GetMapping("/internal/claims/pending")
    PagedResponse<ClaimDto> getPendingInternal(@RequestParam("page") int page, @RequestParam("size") int size);

    @GetMapping("/internal/claims/dashboard")
    OfficerDashboardDto getDashboardInternal();

    @PatchMapping("/internal/claims/{claimId}/status")
    ClaimDto updateStageStatus(@PathVariable("claimId") String claimId, @RequestBody Map<String, Object> body);

    @PutMapping("/internal/claims/{claimId}/approval")
    ClaimDto recordApproval(@PathVariable("claimId") String claimId, @RequestBody Map<String, Object> body);
}
