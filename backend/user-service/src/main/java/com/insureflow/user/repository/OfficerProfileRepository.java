package com.insureflow.user.repository;

import com.insureflow.user.entity.OfficerProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface OfficerProfileRepository extends JpaRepository<OfficerProfile, String> {

    Optional<OfficerProfile> findByUserId(String userId);

    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);
}
