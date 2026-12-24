package com.insureflow.document.mapper;

import com.insureflow.document.dto.response.DocumentResponse;
import com.insureflow.document.entity.ClaimDocument;
import org.springframework.stereotype.Component;

@Component
public class DocumentMapper {

    public DocumentResponse toResponse(ClaimDocument doc) {
        DocumentResponse dto = new DocumentResponse();
        dto.setId(doc.getId());
        dto.setClaimId(doc.getClaimId());
        dto.setCustomerId(doc.getCustomerId());
        dto.setDocumentType(doc.getDocumentType());
        dto.setOriginalFileName(doc.getOriginalFileName());
        dto.setContentType(doc.getContentType());
        dto.setS3Bucket(doc.getS3Bucket());
        dto.setS3ObjectKey(doc.getS3ObjectKey());
        dto.setFileSize(doc.getFileSize());
        dto.setChecksum(doc.getChecksum());
        dto.setVerificationStatus(doc.getVerificationStatus());
        dto.setUploadedAt(doc.getUploadedAt());
        dto.setUpdatedAt(doc.getUpdatedAt());
        return dto;
    }
}
