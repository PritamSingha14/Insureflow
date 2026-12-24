package com.insureflow.document.controller;

import com.insureflow.document.dto.request.DocumentVerificationRequest;
import com.insureflow.document.dto.response.DocumentResponse;
import com.insureflow.document.service.DocumentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Internal endpoints consumed by Review Service via OpenFeign.
@RestController
@RequestMapping("/internal/documents")
public class InternalDocumentController {

    private final DocumentService documentService;

    public InternalDocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @GetMapping("/claim/{claimId}")
    public ResponseEntity<List<DocumentResponse>> listClaimDocumentsInternal(@PathVariable String claimId) {
        return ResponseEntity.ok(documentService.listClaimDocumentsInternal(claimId));
    }

    @PostMapping("/{documentId}/verification")
    public ResponseEntity<DocumentResponse> verifyDocument(
            @PathVariable String documentId,
            @Valid @RequestBody DocumentVerificationRequest request) {
        return ResponseEntity.ok(documentService.verifyDocument(documentId, request));
    }
}
