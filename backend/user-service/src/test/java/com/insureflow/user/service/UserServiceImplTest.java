package com.insureflow.user.service;

import com.insureflow.user.dto.request.ChangePasswordRequest;
import com.insureflow.user.dto.request.CreateOfficerRequest;
import com.insureflow.user.dto.request.RegisterRequest;
import com.insureflow.user.dto.response.OfficerResponse;
import com.insureflow.user.dto.response.UserResponse;
import com.insureflow.user.entity.OfficerProfile;
import com.insureflow.user.entity.User;
import com.insureflow.user.enums.UserRole;
import com.insureflow.user.exception.ApiException;
import com.insureflow.user.mapper.UserMapper;
import com.insureflow.user.repository.OfficerProfileRepository;
import com.insureflow.user.repository.UserRepository;
import com.insureflow.user.service.impl.UserServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private OfficerProfileRepository officerProfileRepository;

    private PasswordEncoder passwordEncoder;
    private UserServiceImpl userService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        userService = new UserServiceImpl(userRepository, officerProfileRepository, passwordEncoder, new UserMapper());
    }

    @Test
    void registerCustomerHashesPasswordAndAssignsCustomerRole() {
        RegisterRequest req = new RegisterRequest();
        req.setFullName("Rahul Sharma");
        req.setEmail("rahul@example.com");
        req.setPhoneNumber("+919876543210");
        req.setPassword("RahulPass123!");

        when(userRepository.existsByEmailIgnoreCase("rahul@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId("USR101");
            return u;
        });

        UserResponse response = userService.registerCustomer(req);

        assertEquals("USR101", response.getId());
        assertEquals(UserRole.CUSTOMER, response.getRole());
        assertFalse(response.isMustChangePassword());
    }

    @Test
    void duplicateEmailThrowsConflict() {
        RegisterRequest req = new RegisterRequest();
        req.setFullName("Rahul Sharma");
        req.setEmail("rahul@example.com");
        req.setPhoneNumber("+919876543210");
        req.setPassword("RahulPass123!");

        when(userRepository.existsByEmailIgnoreCase("rahul@example.com")).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class, () -> userService.registerCustomer(req));
        assertEquals("DUPLICATE_EMAIL", ex.getErrorCode());
    }

    @Test
    void createOfficerRequiresPasswordChangeOnFirstLogin() {
        CreateOfficerRequest req = new CreateOfficerRequest();
        req.setFullName("Amit Roy");
        req.setEmail("amit.roy@insureflow.local");
        req.setPhoneNumber("+919811112222");
        req.setInitialPassword("TempPass123!");
        req.setEmployeeCode("OFF101");
        req.setDepartment("Motor Claims");
        req.setDesignation("Senior Review Officer");

        when(userRepository.existsByEmailIgnoreCase("amit.roy@insureflow.local")).thenReturn(false);
        when(officerProfileRepository.existsByEmployeeCodeIgnoreCase("OFF101")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId("USR-OFF-1");
            return u;
        });
        when(officerProfileRepository.save(any(OfficerProfile.class))).thenAnswer(inv -> {
            OfficerProfile p = inv.getArgument(0);
            p.setId("OFF101");
            return p;
        });

        OfficerResponse officer = userService.createOfficer(req);

        assertEquals("OFF101", officer.getOfficerId());
        assertTrue(officer.isMustChangePassword());
        assertTrue(officer.isEnabled());
    }

    @Test
    void changePasswordClearsMustChangeFlag() {
        User user = new User();
        user.setId("USR-OFF-1");
        user.setPasswordHash(passwordEncoder.encode("OldPass123!"));
        user.setMustChangePassword(true);

        when(userRepository.findById("USR-OFF-1")).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        ChangePasswordRequest req = new ChangePasswordRequest();
        req.setCurrentPassword("OldPass123!");
        req.setNewPassword("NewSecurePass123!");

        userService.changePassword("USR-OFF-1", req);

        assertFalse(user.isMustChangePassword());
        assertNotEquals("NewSecurePass123!", user.getPasswordHash());
        assertTrue(passwordEncoder.matches("NewSecurePass123!", user.getPasswordHash()));
    }
}
