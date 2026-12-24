package com.insureflow.document.controller;

import com.insureflow.document.dto.response.DocumentDownloadResponse;
import com.insureflow.document.dto.response.DocumentResponse;
import com.insureflow.document.enums.DocumentType;
import com.insureflow.document.service.DocumentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private final DocumentService documentService;

    public DocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @PostMapping(value = "/claim/{claimId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<DocumentResponse>> uploadDocuments(
            @PathVariable String claimId,
            @RequestParam(defaultValue = "ACCIDENT_PHOTO") DocumentType documentType,
            @RequestPart("files") List<MultipartFile> files,
            Authentication authentication) {
        List<DocumentResponse> uploaded = documentService.uploadDocuments(
                claimId, authentication.getName(), documentType, files);
        return ResponseEntity.status(HttpStatus.CREATED).body(uploaded);
    }

    @GetMapping("/claim/{claimId}")
    public ResponseEntity<List<DocumentResponse>> listClaimDocuments(
            @PathVariable String claimId,
            Authentication authentication) {
        boolean privileged = hasPrivilegedRole(authentication);
        return ResponseEntity.ok(documentService.listClaimDocuments(claimId, authentication.getName(), privileged));
    }

    @GetMapping("/{documentId}")
    public ResponseEntity<DocumentResponse> getDocument(
            @PathVariable String documentId,
            Authentication authentication) {
        boolean privileged = hasPrivilegedRole(authentication);
        return ResponseEntity.ok(documentService.getDocumentMetadata(documentId, authentication.getName(), privileged));
    }

    @GetMapping("/{documentId}/download")
    public ResponseEntity<DocumentDownloadResponse> downloadDocument(
            @PathVariable String documentId,
            Authentication authentication) {
        boolean privileged = hasPrivilegedRole(authentication);
        return ResponseEntity.ok(documentService.generateDownloadUrl(documentId, authentication.getName(), privileged));
    }

    @DeleteMapping("/{documentId}")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<Map<String, String>> deleteDocument(
            @PathVariable String documentId,
            Authentication authentication) {
        documentService.deleteDocument(documentId, authentication.getName());
        return ResponseEntity.ok(Map.of("message", "Document deleted successfully."));
    }

    private boolean hasPrivilegedRole(Authentication auth) {
        return auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_REVIEW_OFFICER".equals(a.getAuthority())
                        || "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
