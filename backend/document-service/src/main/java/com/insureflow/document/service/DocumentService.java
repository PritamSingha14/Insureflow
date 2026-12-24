package com.insureflow.document.service;

import com.insureflow.document.dto.request.DocumentVerificationRequest;
import com.insureflow.document.dto.response.DocumentDownloadResponse;
import com.insureflow.document.dto.response.DocumentResponse;
import com.insureflow.document.enums.DocumentType;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface DocumentService {

    List<DocumentResponse> uploadDocuments(String claimIdOrNumber,
                                           String customerId,
                                           DocumentType documentType,
                                           List<MultipartFile> files);

    List<DocumentResponse> listClaimDocuments(String claimIdOrNumber, String requesterId, boolean privileged);

    List<DocumentResponse> listClaimDocumentsInternal(String claimIdOrNumber);

    DocumentResponse getDocumentMetadata(String documentId, String requesterId, boolean privileged);

    DocumentDownloadResponse generateDownloadUrl(String documentId, String requesterId, boolean privileged);

    void deleteDocument(String documentId, String customerId);

    DocumentResponse verifyDocument(String documentId, DocumentVerificationRequest request);
}
