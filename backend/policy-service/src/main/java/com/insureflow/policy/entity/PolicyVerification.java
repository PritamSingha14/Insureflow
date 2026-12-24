package com.insureflow.policy.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

// Records formal officer verification of a policy for a specific claim.
@Entity
@Table(name = "policy_verifications")
public class PolicyVerification {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "policy_id", nullable = false, length = 64)
    private String policyId;

    @Column(name = "claim_id", nullable = false, length = 64)
    private String claimId;

    @Column(name = "officer_id", nullable = false, length = 64)
    private String officerId;

    @Column(nullable = false)
    private boolean verified;

    @Column(length = 500)
    private String remarks;

    @Column(name = "verified_at", nullable = false)
    private Instant verifiedAt;

    @PrePersist
    public void onCreate() {
        if (this.id == null || this.id.isBlank()) {
            this.id = "PVER-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        }
        if (this.verifiedAt == null) {
            this.verifiedAt = Instant.now();
        }
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getPolicyId() {
        return policyId;
    }

    public void setPolicyId(String policyId) {
        this.policyId = policyId;
    }

    public String getClaimId() {
        return claimId;
    }

    public void setClaimId(String claimId) {
        this.claimId = claimId;
    }

    public String getOfficerId() {
        return officerId;
    }

    public void setOfficerId(String officerId) {
        this.officerId = officerId;
    }

    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public Instant getVerifiedAt() {
        return verifiedAt;
    }

    public void setVerifiedAt(Instant verifiedAt) {
        this.verifiedAt = verifiedAt;
    }
}
