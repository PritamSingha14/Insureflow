package com.insureflow.user.service.impl;

import com.insureflow.user.dto.request.ChangePasswordRequest;
import com.insureflow.user.dto.request.CreateOfficerRequest;
import com.insureflow.user.dto.request.RegisterRequest;
import com.insureflow.user.dto.request.UpdateProfileRequest;
import com.insureflow.user.dto.response.OfficerResponse;
import com.insureflow.user.dto.response.PagedResponse;
import com.insureflow.user.dto.response.SystemSummaryResponse;
import com.insureflow.user.dto.response.UserResponse;
import com.insureflow.user.entity.OfficerProfile;
import com.insureflow.user.entity.User;
import com.insureflow.user.enums.UserRole;
import com.insureflow.user.exception.ApiException;
import com.insureflow.user.mapper.UserMapper;
import com.insureflow.user.repository.OfficerProfileRepository;
import com.insureflow.user.repository.UserRepository;
import com.insureflow.user.service.UserService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

// Handles customer registration, profile updates, password changes, and admin officer management.
@Service
public class UserServiceImpl implements UserService {

    private static final Logger log = LoggerFactory.getLogger(UserServiceImpl.class);

    private final UserRepository userRepository;
    private final OfficerProfileRepository officerProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;

    public UserServiceImpl(UserRepository userRepository,
                           OfficerProfileRepository officerProfileRepository,
                           PasswordEncoder passwordEncoder,
                           UserMapper userMapper) {
        this.userRepository = userRepository;
        this.officerProfileRepository = officerProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.userMapper = userMapper;
    }

    @Override
    @Transactional
    public UserResponse registerCustomer(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        // Prevent duplicate accounts with the same email
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_EMAIL",
                    "An account with this email already exists.");
        }

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        // Hash password with BCrypt before persisting
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setPhoneNumber(request.getPhoneNumber().trim());
        user.setRole(UserRole.CUSTOMER);
        user.setEnabled(true);
        user.setMustChangePassword(false);

        User saved = userRepository.save(user);
        log.info("Registered new customer userId={}", saved.getId());
        return userMapper.toUserResponse(saved, null);
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUserProfile(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND",
                        "User account was not found."));
        OfficerProfile profile = user.getRole() == UserRole.REVIEW_OFFICER
                ? officerProfileRepository.findByUserId(user.getId()).orElse(null)
                : null;
        return userMapper.toUserResponse(user, profile);
    }

    @Override
    @Transactional
    public UserResponse updateOwnProfile(String userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND",
                        "User account was not found."));

        // Only safe profile attributes can be modified here (role/enabled remain protected)
        user.setFullName(request.getFullName().trim());
        user.setPhoneNumber(request.getPhoneNumber().trim());

        User saved = userRepository.save(user);
        OfficerProfile profile = saved.getRole() == UserRole.REVIEW_OFFICER
                ? officerProfileRepository.findByUserId(saved.getId()).orElse(null)
                : null;
        return userMapper.toUserResponse(saved, profile);
    }

    @Override
    @Transactional
    public void changePassword(String userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND",
                        "User account was not found."));

        // Verify current password before changing to new password
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CURRENT_PASSWORD",
                    "The current password provided is incorrect.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        // Clear first-login password reset flag once user updates password
        user.setMustChangePassword(false);
        userRepository.save(user);
        log.info("Updated password for userId={}", userId);
    }

    @Override
    @Transactional
    public OfficerResponse createOfficer(CreateOfficerRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_EMAIL",
                    "An account with this email already exists.");
        }
        if (officerProfileRepository.existsByEmployeeCodeIgnoreCase(request.getEmployeeCode().trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_EMPLOYEE_CODE",
                    "An officer with this employee code already exists.");
        }

        User officerUser = new User();
        officerUser.setFullName(request.getFullName().trim());
        officerUser.setEmail(normalizedEmail);
        officerUser.setPasswordHash(passwordEncoder.encode(request.getInitialPassword()));
        officerUser.setPhoneNumber(request.getPhoneNumber().trim());
        officerUser.setRole(UserRole.REVIEW_OFFICER);
        officerUser.setEnabled(true);
        // Require officer to rotate temporary password on first login
        officerUser.setMustChangePassword(true);
        User savedUser = userRepository.save(officerUser);

        OfficerProfile profile = new OfficerProfile();
        profile.setUserId(savedUser.getId());
        profile.setEmployeeCode(request.getEmployeeCode().trim().toUpperCase());
        profile.setDepartment(request.getDepartment().trim());
        profile.setDesignation(request.getDesignation().trim());
        OfficerProfile savedProfile = officerProfileRepository.save(profile);

        log.info("Created review officer userId={} employeeCode={}", savedUser.getId(), savedProfile.getEmployeeCode());
        return userMapper.toOfficerResponse(savedUser, savedProfile);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<OfficerResponse> listOfficers(Pageable pageable) {
        Page<User> page = userRepository.findByRole(UserRole.REVIEW_OFFICER, pageable);
        List<OfficerResponse> content = page.getContent().stream()
                .map(user -> {
                    OfficerProfile profile = officerProfileRepository.findByUserId(user.getId())
                            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "OFFICER_PROFILE_NOT_FOUND",
                                    "Officer profile not found for user."));
                    return userMapper.toOfficerResponse(user, profile);
                })
                .toList();
        return new PagedResponse<>(content, page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages(), page.isLast());
    }

    @Override
    @Transactional(readOnly = true)
    public OfficerResponse getOfficerById(String officerOrUserId) {
        OfficerProfile profile = findOfficerProfile(officerOrUserId);
        User user = userRepository.findById(profile.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND",
                        "Officer user account was not found."));
        return userMapper.toOfficerResponse(user, profile);
    }

    @Override
    @Transactional
    public OfficerResponse updateOfficerStatus(String officerOrUserId, boolean enabled) {
        OfficerProfile profile = findOfficerProfile(officerOrUserId);
        User user = userRepository.findById(profile.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND",
                        "Officer user account was not found."));

        user.setEnabled(enabled);
        User savedUser = userRepository.save(user);
        log.info("Updated officer status userId={} enabled={}", savedUser.getId(), enabled);
        return userMapper.toOfficerResponse(savedUser, profile);
    }

    @Override
    @Transactional(readOnly = true)
    public SystemSummaryResponse getSystemSummary() {
        SystemSummaryResponse summary = new SystemSummaryResponse();
        summary.setPlatformName("InsureFlow Digital Insurance Claim Processing Platform");
        summary.setTotalUsers(userRepository.count());
        summary.setTotalCustomers(userRepository.countByRole(UserRole.CUSTOMER));
        summary.setTotalOfficers(userRepository.countByRole(UserRole.REVIEW_OFFICER));
        summary.setActiveOfficers(userRepository.countByRoleAndEnabledTrue(UserRole.REVIEW_OFFICER));
        summary.setTotalAdmins(userRepository.countByRole(UserRole.ADMIN));
        return summary;
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse findByEmailOrThrow(String email) {
        User user = userRepository.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND",
                        "User account was not found."));
        OfficerProfile profile = user.getRole() == UserRole.REVIEW_OFFICER
                ? officerProfileRepository.findByUserId(user.getId()).orElse(null)
                : null;
        return userMapper.toUserResponse(user, profile);
    }

    private OfficerProfile findOfficerProfile(String officerOrUserId) {
        // Accept either the OfficerProfile ID (OFF-...) or User ID (USR-...)
        return officerProfileRepository.findById(officerOrUserId)
                .or(() -> officerProfileRepository.findByUserId(officerOrUserId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "OFFICER_NOT_FOUND",
                        "Review officer was not found."));
    }
}
