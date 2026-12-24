package com.insureflow.document.repository;

import com.insureflow.document.entity.ClaimDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClaimDocumentRepository extends JpaRepository<ClaimDocument, String> {

    List<ClaimDocument> findByClaimIdOrderByUploadedAtAsc(String claimId);
}
