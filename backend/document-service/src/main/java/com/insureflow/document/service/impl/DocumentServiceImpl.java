package com.insureflow.document.service.impl;

import com.insureflow.document.client.ClaimServiceClient;
import com.insureflow.document.dto.request.DocumentVerificationRequest;
import com.insureflow.document.dto.response.ClaimInfoDto;
import com.insureflow.document.dto.response.DocumentDownloadResponse;
import com.insureflow.document.dto.response.DocumentResponse;
import com.insureflow.document.entity.ClaimDocument;
import com.insureflow.document.entity.DocumentVerification;
import com.insureflow.document.enums.DocumentType;
import com.insureflow.document.enums.VerificationStatus;
import com.insureflow.document.exception.ApiException;
import com.insureflow.document.mapper.DocumentMapper;
import com.insureflow.document.repository.ClaimDocumentRepository;
import com.insureflow.document.repository.DocumentVerificationRepository;
import com.insureflow.document.service.DocumentService;
import com.insureflow.document.validation.DocumentFileValidator;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

// Handles S3 upload/download with SHA-256 checksums, orphan cleanup, and PostgreSQL metadata tracking.
@Service
public class DocumentServiceImpl implements DocumentService {

    private static final Logger log = LoggerFactory.getLogger(DocumentServiceImpl.class);

    private final ClaimDocumentRepository documentRepository;
    private final DocumentVerificationRepository verificationRepository;
    private final ClaimServiceClient claimServiceClient;
    private final DocumentFileValidator fileValidator;
    private final DocumentMapper documentMapper;
    private final S3Client s3Client;
    private final S3Presigner s3Presigner;

    @Value("${aws.s3.bucket:insureflow-claim-documents}")
    private String s3Bucket;

    @Value("${aws.s3.presign-minutes:5}")
    private long presignMinutes;

    public DocumentServiceImpl(ClaimDocumentRepository documentRepository,
                               DocumentVerificationRepository verificationRepository,
                               ClaimServiceClient claimServiceClient,
                               DocumentFileValidator fileValidator,
                               DocumentMapper documentMapper,
                               S3Client s3Client,
                               S3Presigner s3Presigner) {
        this.documentRepository = documentRepository;
        this.verificationRepository = verificationRepository;
        this.claimServiceClient = claimServiceClient;
        this.fileValidator = fileValidator;
        this.documentMapper = documentMapper;
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
    }

    @Override
    @Transactional
    public List<DocumentResponse> uploadDocuments(String claimIdOrNumber,
                                                  String customerId,
                                                  DocumentType documentType,
                                                  List<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DOCUMENT",
                    "At least one file must be provided.");
        }

        // Verify claim ownership and state through Claim Service before uploading anything to S3
        ClaimInfoDto claim = fetchClaimOrThrow(claimIdOrNumber);
        if (!claim.getCustomerId().equals(customerId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You cannot upload documents to another customer's claim.");
        }
        if ("REJECTED".equals(claim.getOverallStatus()) || "SETTLED".equals(claim.getOverallStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Cannot upload documents to a closed claim.");
        }

        List<DocumentResponse> uploadedResponses = new ArrayList<>();
        for (MultipartFile file : files) {
            String safeFileName = fileValidator.validateAndSanitizeFileName(file);
            String docId = "DOC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            String keyRef = claim.getClaimNumber() != null ? claim.getClaimNumber() : claim.getId();
            String s3ObjectKey = String.format("claims/%s/%s/%s", keyRef, docId, safeFileName);

            byte[] bytes;
            try {
                bytes = file.getBytes();
            } catch (IOException ex) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DOCUMENT", "Could not read file bytes.");
            }
            String checksum = sha256Hex(bytes);

            // Upload binary content to private S3 bucket first
            try {
                PutObjectRequest putRequest = PutObjectRequest.builder()
                        .bucket(s3Bucket)
                        .key(s3ObjectKey)
                        .contentType(file.getContentType())
                        .contentLength((long) bytes.length)
                        .build();
                s3Client.putObject(putRequest, RequestBody.fromBytes(bytes));
            } catch (SdkException ex) {
                log.error("S3 upload failed for key={}: {}", s3ObjectKey, ex.getMessage());
                throw new ApiException(HttpStatus.BAD_GATEWAY, "DOCUMENT_UPLOAD_FAILED",
                        "Failed to upload document to cloud storage.");
            }

            // Persist metadata in PostgreSQL; delete S3 object if DB save fails to avoid orphaned files
            try {
                ClaimDocument doc = new ClaimDocument();
                doc.setId(docId);
                doc.setClaimId(claim.getId());
                doc.setCustomerId(customerId);
                doc.setDocumentType(documentType);
                doc.setOriginalFileName(safeFileName);
                doc.setContentType(file.getContentType());
                doc.setS3Bucket(s3Bucket);
                doc.setS3ObjectKey(s3ObjectKey);
                doc.setFileSize(bytes.length);
                doc.setChecksum(checksum);
                doc.setVerificationStatus(VerificationStatus.PENDING);

                ClaimDocument saved = documentRepository.save(doc);
                uploadedResponses.add(documentMapper.toResponse(saved));
            } catch (RuntimeException dbEx) {
                log.error("Metadata persistence failed after S3 upload; cleaning up key={}", s3ObjectKey, dbEx);
                try {
                    s3Client.deleteObject(DeleteObjectRequest.builder()
                            .bucket(s3Bucket)
                            .key(s3ObjectKey)
                            .build());
                } catch (Exception cleanupEx) {
                    log.warn("Orphan S3 cleanup failed for key={}: {}", s3ObjectKey, cleanupEx.getMessage());
                }
                throw dbEx;
            }
        }

        // Notify Claim Service so claims in MORE_DOCUMENTS_REQUIRED move back to PENDING review
        if ("MORE_DOCUMENTS_REQUIRED".equals(claim.getDocumentStatus())) {
            try {
                claimServiceClient.notifyDocumentsUploaded(claim.getId(), customerId);
            } catch (FeignException ex) {
                log.warn("Could not notify Claim Service of additional upload for claimId={}: {}",
                        claim.getId(), ex.getMessage());
            }
        }

        log.info("Uploaded {} document(s) for claimId={} customerId={}", uploadedResponses.size(), claim.getId(), customerId);
        return uploadedResponses;
    }

    @Override
    @Transactional(readOnly = true)
    public List<DocumentResponse> listClaimDocuments(String claimIdOrNumber, String requesterId, boolean privileged) {
        ClaimInfoDto claim = fetchClaimOrThrow(claimIdOrNumber);
        if (!privileged && !claim.getCustomerId().equals(requesterId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You are not authorized to view documents for this claim.");
        }
        return documentRepository.findByClaimIdOrderByUploadedAtAsc(claim.getId()).stream()
                .map(documentMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<DocumentResponse> listClaimDocumentsInternal(String claimIdOrNumber) {
        ClaimInfoDto claim = fetchClaimOrThrow(claimIdOrNumber);
        return documentRepository.findByClaimIdOrderByUploadedAtAsc(claim.getId()).stream()
                .map(documentMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public DocumentResponse getDocumentMetadata(String documentId, String requesterId, boolean privileged) {
        ClaimDocument doc = findDocumentOrThrow(documentId);
        if (!privileged && !doc.getCustomerId().equals(requesterId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You are not authorized to access this document.");
        }
        return documentMapper.toResponse(doc);
    }

    @Override
    @Transactional(readOnly = true)
    public DocumentDownloadResponse generateDownloadUrl(String documentId, String requesterId, boolean privileged) {
        ClaimDocument doc = findDocumentOrThrow(documentId);
        if (!privileged && !doc.getCustomerId().equals(requesterId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You are not authorized to download this document.");
        }

        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(doc.getS3Bucket())
                .key(doc.getS3ObjectKey())
                .build();
        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(Duration.ofMinutes(presignMinutes))
                .getObjectRequest(getObjectRequest)
                .build();

        PresignedGetObjectRequest presigned = s3Presigner.presignGetObject(presignRequest);
        return new DocumentDownloadResponse(
                doc.getId(),
                doc.getOriginalFileName(),
                presigned.url().toString(),
                Instant.now().plus(Duration.ofMinutes(presignMinutes)));
    }

    @Override
    @Transactional
    public void deleteDocument(String documentId, String customerId) {
        ClaimDocument doc = findDocumentOrThrow(documentId);
        if (!doc.getCustomerId().equals(customerId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You can only delete your own documents.");
        }
        if (doc.getVerificationStatus() == VerificationStatus.VERIFIED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Verified documents cannot be deleted.");
        }

        ClaimInfoDto claim = fetchClaimOrThrow(doc.getClaimId());
        if (!"DRAFT".equals(claim.getOverallStatus())
                && !"SUBMITTED".equals(claim.getOverallStatus())
                && !"MORE_INFO_REQUIRED".equals(claim.getOverallStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Documents cannot be deleted in claim state: " + claim.getOverallStatus());
        }

        s3Client.deleteObject(DeleteObjectRequest.builder()
                .bucket(doc.getS3Bucket())
                .key(doc.getS3ObjectKey())
                .build());
        documentRepository.delete(doc);
    }

    @Override
    @Transactional
    public DocumentResponse verifyDocument(String documentId, DocumentVerificationRequest request) {
        ClaimDocument doc = findDocumentOrThrow(documentId);
        doc.setVerificationStatus(request.getStatus());
        ClaimDocument saved = documentRepository.save(doc);

        DocumentVerification verification = new DocumentVerification();
        verification.setDocumentId(doc.getId());
        verification.setClaimId(doc.getClaimId());
        verification.setOfficerId(request.getOfficerId());
        verification.setStatus(request.getStatus());
        verification.setRemarks(request.getRemarks());
        verificationRepository.save(verification);

        return documentMapper.toResponse(saved);
    }

    private ClaimDocument findDocumentOrThrow(String documentId) {
        return documentRepository.findById(documentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND",
                        "Document was not found."));
    }

    private ClaimInfoDto fetchClaimOrThrow(String claimIdOrNumber) {
        try {
            return claimServiceClient.getClaimInternal(claimIdOrNumber);
        } catch (FeignException.NotFound ex) {
            throw new ApiException(HttpStatus.NOT_FOUND, "CLAIM_NOT_FOUND",
                    "The requested claim does not exist.");
        } catch (FeignException ex) {
            log.error("Claim service call failed status={}: {}", ex.status(), ex.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_SERVICE_UNAVAILABLE",
                    "Claim Service is temporarily unavailable.");
        }
    }

    private String sha256Hex(byte[] bytes) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(bytes);
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm missing", ex);
        }
    }
}
