package com.insureflow.review.dto.request;

public class AssignClaimRequest {

    // Optional: if omitted by an officer, assigns the claim to the logged-in officer
    private String officerId;

    public String getOfficerId() {
        return officerId;
    }

    public void setOfficerId(String officerId) {
        this.officerId = officerId;
    }
}
