package com.insureflow.user.controller;

import com.insureflow.user.dto.request.CreateOfficerRequest;
import com.insureflow.user.dto.request.UpdateOfficerStatusRequest;
import com.insureflow.user.dto.response.OfficerResponse;
import com.insureflow.user.dto.response.PagedResponse;
import com.insureflow.user.dto.response.SystemSummaryResponse;
import com.insureflow.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// Admin-only endpoints for creating/managing review officers and viewing basic system counts.
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminOfficerController {

    private final UserService userService;

    public AdminOfficerController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/officers")
    public ResponseEntity<OfficerResponse> createOfficer(@Valid @RequestBody CreateOfficerRequest request) {
        OfficerResponse created = userService.createOfficer(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/officers")
    public ResponseEntity<PagedResponse<OfficerResponse>> listOfficers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        Sort sort = "asc".equalsIgnoreCase(sortDir) ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        return ResponseEntity.ok(userService.listOfficers(pageable));
    }

    @GetMapping("/officers/{officerId}")
    public ResponseEntity<OfficerResponse> getOfficer(@PathVariable String officerId) {
        return ResponseEntity.ok(userService.getOfficerById(officerId));
    }

    @PatchMapping("/officers/{officerId}/status")
    public ResponseEntity<OfficerResponse> updateOfficerStatus(
            @PathVariable String officerId,
            @Valid @RequestBody UpdateOfficerStatusRequest request) {
        return ResponseEntity.ok(userService.updateOfficerStatus(officerId, request.getEnabled()));
    }

    @GetMapping("/system/summary")
    public ResponseEntity<SystemSummaryResponse> getSystemSummary() {
        return ResponseEntity.ok(userService.getSystemSummary());
    }
}
