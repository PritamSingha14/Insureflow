package com.insureflow.review.service;

import com.insureflow.review.client.ClaimServiceClient;
import com.insureflow.review.dto.response.OfficerDashboardDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardCacheServiceTest {

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private ValueOperations<String, String> valueOps;

    @Mock
    private ClaimServiceClient claimServiceClient;

    private DashboardCacheService cacheService;

    @BeforeEach
    void setUp() {
        cacheService = new DashboardCacheService(redisTemplate, new ObjectMapper(), claimServiceClient);
    }

    @Test
    void cacheMissFetchesFromClaimServiceAndPopulatesRedisKeys() {
        when(redisTemplate.opsForValue()).thenReturn(valueOps);
        when(valueOps.get(DashboardCacheService.KEY_SUMMARY)).thenReturn(null);

        OfficerDashboardDto dbSummary = new OfficerDashboardDto();
        dbSummary.setPendingClaimsCount(5);
        dbSummary.setPolicyPendingCount(2);
        dbSummary.setDocumentPendingCount(2);
        dbSummary.setApprovalPendingCount(1);
        when(claimServiceClient.getDashboardInternal()).thenReturn(dbSummary);

        OfficerDashboardDto result = cacheService.getDashboardSummary();

        assertFalse(result.isServedFromCache());
        assertEquals(5, result.getPendingClaimsCount());
        verify(valueOps, times(1)).set(eq(DashboardCacheService.KEY_SUMMARY), anyString(), any(Duration.class));
        verify(valueOps, times(1)).set(eq(DashboardCacheService.KEY_POLICY_PENDING), eq("2"), any(Duration.class));
    }

    @Test
    void cacheHitReturnsCachedDtoWithoutCallingClaimService() {
        when(redisTemplate.opsForValue()).thenReturn(valueOps);
        String cachedJson = "{\"pendingClaimsCount\":5,\"policyPendingCount\":2,\"documentPendingCount\":2,\"approvalPendingCount\":1}";
        when(valueOps.get(DashboardCacheService.KEY_SUMMARY)).thenReturn(cachedJson);

        OfficerDashboardDto result = cacheService.getDashboardSummary();

        assertTrue(result.isServedFromCache());
        assertEquals(5, result.getPendingClaimsCount());
        verify(claimServiceClient, times(0)).getDashboardInternal();
    }

    @Test
    void invalidationDeletesOnlyOfficerDashboardKeys() {
        cacheService.invalidateDashboardCache();

        verify(redisTemplate).delete(List.of(
                DashboardCacheService.KEY_SUMMARY,
                DashboardCacheService.KEY_POLICY_PENDING,
                DashboardCacheService.KEY_DOCUMENT_PENDING,
                DashboardCacheService.KEY_APPROVAL_PENDING
        ));
    }
}
