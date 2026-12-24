package com.insureflow.review.dto.response;

public class OfficerDashboardDto {

    private long pendingClaimsCount;
    private long policyPendingCount;
    private long documentPendingCount;
    private long approvalPendingCount;
    private boolean servedFromCache;

    public long getPendingClaimsCount() {
        return pendingClaimsCount;
    }

    public void setPendingClaimsCount(long pendingClaimsCount) {
        this.pendingClaimsCount = pendingClaimsCount;
    }

    public long getPolicyPendingCount() {
        return policyPendingCount;
    }

    public void setPolicyPendingCount(long policyPendingCount) {
        this.policyPendingCount = policyPendingCount;
    }

    public long getDocumentPendingCount() {
        return documentPendingCount;
    }

    public void setDocumentPendingCount(long documentPendingCount) {
        this.documentPendingCount = documentPendingCount;
    }

    public long getApprovalPendingCount() {
        return approvalPendingCount;
    }

    public void setApprovalPendingCount(long approvalPendingCount) {
        this.approvalPendingCount = approvalPendingCount;
    }

    public boolean isServedFromCache() {
        return servedFromCache;
    }

    public void setServedFromCache(boolean servedFromCache) {
        this.servedFromCache = servedFromCache;
    }
}
