package com.insureflow.review.service;

import com.insureflow.review.client.ClaimServiceClient;
import com.insureflow.review.dto.response.OfficerDashboardDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.List;

// Implements Redis cache-aside for officer dashboard counts without touching session keys.
@Service
public class DashboardCacheService {

    private static final Logger log = LoggerFactory.getLogger(DashboardCacheService.class);

    public static final String KEY_SUMMARY = "officer:dashboard:summary";
    public static final String KEY_POLICY_PENDING = "officer:dashboard:policy-pending";
    public static final String KEY_DOCUMENT_PENDING = "officer:dashboard:document-pending";
    public static final String KEY_APPROVAL_PENDING = "officer:dashboard:approval-pending";

    private static final Duration CACHE_TTL = Duration.ofSeconds(45);

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final ClaimServiceClient claimServiceClient;

    public DashboardCacheService(StringRedisTemplate redisTemplate,
                                 ObjectMapper objectMapper,
                                 ClaimServiceClient claimServiceClient) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
        this.claimServiceClient = claimServiceClient;
    }

    public OfficerDashboardDto getDashboardSummary() {
        // 1. Try reading cached summary from Redis first
        try {
            String cachedJson = redisTemplate.opsForValue().get(KEY_SUMMARY);
            if (cachedJson != null && !cachedJson.isBlank()) {
                OfficerDashboardDto cached = objectMapper.readValue(cachedJson, OfficerDashboardDto.class);
                cached.setServedFromCache(true);
                return cached;
            }
        } catch (Exception ex) {
            log.warn("Redis cache read failed for dashboard; falling back to Claim Service: {}", ex.getMessage());
        }

        // 2. Cache miss: rebuild from Claim Service (PostgreSQL is the source of truth)
        OfficerDashboardDto fresh = claimServiceClient.getDashboardInternal();
        fresh.setServedFromCache(false);

        // 3. Populate individual dashboard keys with short 45s TTL
        try {
            String json = objectMapper.writeValueAsString(fresh);
            redisTemplate.opsForValue().set(KEY_SUMMARY, json, CACHE_TTL);
            redisTemplate.opsForValue().set(KEY_POLICY_PENDING, String.valueOf(fresh.getPolicyPendingCount()), CACHE_TTL);
            redisTemplate.opsForValue().set(KEY_DOCUMENT_PENDING, String.valueOf(fresh.getDocumentPendingCount()), CACHE_TTL);
            redisTemplate.opsForValue().set(KEY_APPROVAL_PENDING, String.valueOf(fresh.getApprovalPendingCount()), CACHE_TTL);
        } catch (Exception ex) {
            log.warn("Redis cache write failed for dashboard: {}", ex.getMessage());
        }

        return fresh;
    }

    public void invalidateDashboardCache() {
        // Delete ONLY dashboard cache keys; never delete insureflow:session:* keys
        try {
            redisTemplate.delete(List.of(
                    KEY_SUMMARY,
                    KEY_POLICY_PENDING,
                    KEY_DOCUMENT_PENDING,
                    KEY_APPROVAL_PENDING
            ));
        } catch (Exception ex) {
            log.warn("Redis cache invalidation failed: {}", ex.getMessage());
        }
    }
}
