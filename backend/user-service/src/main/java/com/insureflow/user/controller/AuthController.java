package com.insureflow.user.controller;

import com.insureflow.user.dto.request.ChangePasswordRequest;
import com.insureflow.user.dto.request.LoginRequest;
import com.insureflow.user.dto.request.RegisterRequest;
import com.insureflow.user.dto.response.AuthResponse;
import com.insureflow.user.dto.response.UserResponse;
import com.insureflow.user.service.UserService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

// Public & authenticated authentication endpoints backed by Spring Security + Redis HttpSession.
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;

    @Value("${insureflow.session.cookie-name:INSUREFLOW_SESSION}")
    private String cookieName;

    public AuthController(UserService userService,
                          AuthenticationManager authenticationManager,
                          SecurityContextRepository securityContextRepository) {
        this.userService = userService;
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        UserResponse created = userService.registerCustomer(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new AuthResponse("Customer registered successfully.", created));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request,
                                              HttpServletRequest httpRequest,
                                              HttpServletResponse httpResponse) {
        // 1. Verify email and BCrypt password via Spring Security AuthenticationManager
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail().trim(), request.getPassword()));

        // 2. Load sanitized user details (no password hash)
        UserResponse user = userService.findByEmailOrThrow(request.getEmail());

        // 3. Protect against session fixation by issuing a fresh session ID if a session already existed
        HttpSession existingSession = httpRequest.getSession(false);
        if (existingSession != null) {
            existingSession.invalidate();
        }
        HttpSession session = httpRequest.getSession(true);

        // 4. Store only standard JDK/Spring Security classes in Redis so all 6 microservices deserialize cleanly
        UsernamePasswordAuthenticationToken sessionAuth = new UsernamePasswordAuthenticationToken(
                user.getId(),
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(sessionAuth);
        SecurityContextHolder.setContext(context);

        session.setAttribute("userId", user.getId());
        session.setAttribute("userEmail", user.getEmail());
        session.setAttribute("userRole", user.getRole().name());
        session.setAttribute("fullName", user.getFullName());
        session.setAttribute("mustChangePassword", user.isMustChangePassword());

        // 5. Persist SecurityContext into the Redis-backed HttpSession
        securityContextRepository.saveContext(context, httpRequest, httpResponse);

        return ResponseEntity.ok(new AuthResponse("Login successful.", user));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            // Removes session entry from Redis
            session.invalidate();
        }
        SecurityContextHolder.clearContext();

        Cookie clearCookie = new Cookie(cookieName, "");
        clearCookie.setPath("/");
        clearCookie.setHttpOnly(true);
        clearCookie.setMaxAge(0);
        response.addCookie(clearCookie);

        return ResponseEntity.ok(Map.of("message", "Logged out successfully."));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(@Valid @RequestBody ChangePasswordRequest request,
                                                              Authentication authentication,
                                                              HttpServletRequest httpRequest) {
        String userId = authentication.getName();
        userService.changePassword(userId, request);

        HttpSession session = httpRequest.getSession(false);
        if (session != null) {
            session.setAttribute("mustChangePassword", false);
        }

        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }
}
