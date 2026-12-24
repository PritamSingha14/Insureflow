package com.insureflow.user.mapper;

import com.insureflow.user.dto.response.OfficerResponse;
import com.insureflow.user.dto.response.UserResponse;
import com.insureflow.user.entity.OfficerProfile;
import com.insureflow.user.entity.User;
import org.springframework.stereotype.Component;

// Converts JPA entities into safe API DTOs without ever exposing password hashes.
@Component
public class UserMapper {

    public UserResponse toUserResponse(User user, OfficerProfile profile) {
        UserResponse response = new UserResponse();
        response.setId(user.getId());
        response.setFullName(user.getFullName());
        response.setEmail(user.getEmail());
        response.setPhoneNumber(user.getPhoneNumber());
        response.setRole(user.getRole());
        response.setEnabled(user.isEnabled());
        response.setMustChangePassword(user.isMustChangePassword());
        response.setCreatedAt(user.getCreatedAt());
        response.setUpdatedAt(user.getUpdatedAt());
        if (profile != null) {
            response.setOfficerProfile(toOfficerResponse(user, profile));
        }
        return response;
    }

    public OfficerResponse toOfficerResponse(User user, OfficerProfile profile) {
        OfficerResponse response = new OfficerResponse();
        response.setOfficerId(profile.getId());
        response.setUserId(user.getId());
        response.setFullName(user.getFullName());
        response.setEmail(user.getEmail());
        response.setPhoneNumber(user.getPhoneNumber());
        response.setEmployeeCode(profile.getEmployeeCode());
        response.setDepartment(profile.getDepartment());
        response.setDesignation(profile.getDesignation());
        response.setEnabled(user.isEnabled());
        response.setMustChangePassword(user.isMustChangePassword());
        response.setCreatedAt(profile.getCreatedAt());
        return response;
    }
}
