package com.insureflow.document.dto.response;

import java.time.Instant;

public class DocumentDownloadResponse {

    private String documentId;
    private String fileName;
    private String downloadUrl;
    private Instant expiresAt;

    public DocumentDownloadResponse() {
    }

    public DocumentDownloadResponse(String documentId, String fileName, String downloadUrl, Instant expiresAt) {
        this.documentId = documentId;
        this.fileName = fileName;
        this.downloadUrl = downloadUrl;
        this.expiresAt = expiresAt;
    }

    public String getDocumentId() {
        return documentId;
    }

    public void setDocumentId(String documentId) {
        this.documentId = documentId;
    }

    public String getFileName() {
        return fileName;
    }

    public void setFileName(String fileName) {
        this.fileName = fileName;
    }

    public String getDownloadUrl() {
        return downloadUrl;
    }

    public void setDownloadUrl(String downloadUrl) {
        this.downloadUrl = downloadUrl;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(Instant expiresAt) {
        this.expiresAt = expiresAt;
    }
}
