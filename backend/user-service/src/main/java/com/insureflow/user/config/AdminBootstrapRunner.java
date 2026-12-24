package com.insureflow.user.config;

import com.insureflow.user.entity.User;
import com.insureflow.user.enums.UserRole;
import com.insureflow.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

// Creates the initial ADMIN account from environment variables on first startup (never hardcoded).
@Component
public class AdminBootstrapRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${insureflow.admin.bootstrap-email:admin@insureflow.local}")
    private String adminEmail;

    @Value("${insureflow.admin.bootstrap-password:}")
    private String adminPassword;

    @Value("${insureflow.admin.bootstrap-name:System Administrator}")
    private String adminName;

    public AdminBootstrapRunner(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (adminPassword == null || adminPassword.isBlank()) {
            log.info("ADMIN_BOOTSTRAP_PASSWORD is not set; skipping bootstrap admin creation.");
            return;
        }

        if (userRepository.existsByEmailIgnoreCase(adminEmail.trim())) {
            log.debug("Bootstrap admin already exists for email={}", adminEmail);
            return;
        }

        User admin = new User();
        admin.setId("ADM-001");
        admin.setFullName(adminName);
        admin.setEmail(adminEmail.trim().toLowerCase());
        admin.setPasswordHash(passwordEncoder.encode(adminPassword));
        admin.setPhoneNumber("+910000000000");
        admin.setRole(UserRole.ADMIN);
        admin.setEnabled(true);
        admin.setMustChangePassword(false);

        userRepository.save(admin);
        log.info("Created bootstrap ADMIN account email={}", admin.getEmail());
    }
}
