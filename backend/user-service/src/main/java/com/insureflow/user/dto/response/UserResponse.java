package com.insureflow.user.dto.response;

import com.insureflow.user.enums.UserRole;
import java.time.Instant;

// Public user profile DTO; passwordHash is intentionally omitted.
public class UserResponse {

    private String id;
    private String fullName;
    private String email;
    private String phoneNumber;
    private UserRole role;
    private boolean enabled;
    private boolean mustChangePassword;
    private Instant createdAt;
    private Instant updatedAt;
    private OfficerResponse officerProfile;

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public boolean isMustChangePassword() {
        return mustChangePassword;
    }

    public void setMustChangePassword(boolean mustChangePassword) {
        this.mustChangePassword = mustChangePassword;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public OfficerResponse getOfficerProfile() {
        return officerProfile;
    }

    public void setOfficerProfile(OfficerResponse officerProfile) {
        this.officerProfile = officerProfile;
    }
}
