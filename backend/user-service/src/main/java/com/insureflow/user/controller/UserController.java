package com.insureflow.user.controller;

import com.insureflow.user.dto.request.UpdateProfileRequest;
import com.insureflow.user.dto.response.UserResponse;
import com.insureflow.user.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Authenticated profile endpoints for any logged-in user (customer, officer, or admin).
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getMyProfile(Authentication authentication) {
        // Principal name is always the authenticated user's ID from Redis session
        return ResponseEntity.ok(userService.getUserProfile(authentication.getName()));
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateMyProfile(@Valid @RequestBody UpdateProfileRequest request,
                                                        Authentication authentication,
                                                        HttpServletRequest httpRequest) {
        UserResponse updated = userService.updateOwnProfile(authentication.getName(), request);
        HttpSession session = httpRequest.getSession(false);
        if (session != null) {
            session.setAttribute("fullName", updated.getFullName());
        }
        return ResponseEntity.ok(updated);
    }
}
