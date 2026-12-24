package com.insureflow.user.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.List;

// Protects /internal/** endpoints so only peer microservices holding the shared internal token can call them.
public class InternalServiceTokenFilter extends OncePerRequestFilter {

    private final String expectedToken;

    public InternalServiceTokenFilter(String expectedToken) {
        this.expectedToken = expectedToken;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String path = request.getRequestURI();
        if (path != null && path.startsWith("/internal/")) {
            String provided = request.getHeader("X-Internal-Service-Token");
            if (provided == null || !constantTimeEquals(expectedToken, provided)) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.getWriter().write(String.format(
                        "{\"timestamp\":\"%s\",\"status\":403,\"errorCode\":\"FORBIDDEN_INTERNAL_CALL\","
                                + "\"message\":\"Valid internal service token is required.\",\"path\":\"%s\"}",
                        Instant.now().toString(),
                        path.replace("\"", "\\\"")));
                return;
            }

            // Use an isolated SecurityContext for the stateless internal call and restore afterwards
            SecurityContext previous = SecurityContextHolder.getContext();
            SecurityContext internalContext = SecurityContextHolder.createEmptyContext();
            internalContext.setAuthentication(new UsernamePasswordAuthenticationToken(
                    "INTERNAL_SERVICE", null, List.of(new SimpleGrantedAuthority("ROLE_INTERNAL"))));
            SecurityContextHolder.setContext(internalContext);
            try {
                filterChain.doFilter(request, response);
            } finally {
                SecurityContextHolder.setContext(previous);
            }
            return;
        }

        filterChain.doFilter(request, response);
    }

    private boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) {
            return false;
        }
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
