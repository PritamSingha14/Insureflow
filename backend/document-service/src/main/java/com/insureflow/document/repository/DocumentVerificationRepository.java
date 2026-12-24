package com.insureflow.document.repository;

import com.insureflow.document.entity.DocumentVerification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentVerificationRepository extends JpaRepository<DocumentVerification, String> {

    List<DocumentVerification> findByDocumentIdOrderByVerifiedAtDesc(String documentId);
}
