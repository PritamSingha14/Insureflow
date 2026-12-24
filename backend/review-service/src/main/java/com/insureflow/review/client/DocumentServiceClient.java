package com.insureflow.review.client;

import com.insureflow.review.dto.response.DocumentDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;
import java.util.Map;

@FeignClient(name = "DOCUMENT-SERVICE", configuration = FeignClientConfig.class)
public interface DocumentServiceClient {

    @GetMapping("/internal/documents/claim/{claimId}")
    List<DocumentDto> listClaimDocumentsInternal(@PathVariable("claimId") String claimId);

    @PostMapping("/internal/documents/{documentId}/verification")
    DocumentDto verifyDocument(@PathVariable("documentId") String documentId, @RequestBody Map<String, Object> body);
}
