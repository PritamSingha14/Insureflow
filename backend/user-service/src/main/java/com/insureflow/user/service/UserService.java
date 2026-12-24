package com.insureflow.user.service;

import com.insureflow.user.dto.request.ChangePasswordRequest;
import com.insureflow.user.dto.request.CreateOfficerRequest;
import com.insureflow.user.dto.request.RegisterRequest;
import com.insureflow.user.dto.request.UpdateProfileRequest;
import com.insureflow.user.dto.response.OfficerResponse;
import com.insureflow.user.dto.response.PagedResponse;
import com.insureflow.user.dto.response.SystemSummaryResponse;
import com.insureflow.user.dto.response.UserResponse;
import org.springframework.data.domain.Pageable;

public interface UserService {

    UserResponse registerCustomer(RegisterRequest request);

    UserResponse getUserProfile(String userId);

    UserResponse updateOwnProfile(String userId, UpdateProfileRequest request);

    void changePassword(String userId, ChangePasswordRequest request);

    OfficerResponse createOfficer(CreateOfficerRequest request);

    PagedResponse<OfficerResponse> listOfficers(Pageable pageable);

    OfficerResponse getOfficerById(String officerOrUserId);

    OfficerResponse updateOfficerStatus(String officerOrUserId, boolean enabled);

    SystemSummaryResponse getSystemSummary();

    UserResponse findByEmailOrThrow(String email);
}
