import { axiosClient } from './axiosClient';
import { API_ENDPOINTS } from './endpoints';
import type {
  ApprovalDecisionRequest,
  ClaimResponse,
  DocumentReviewRequest,
  OfficerDashboardDto,
  PagedResponse,
  PolicyReviewRequest,
  ReviewAggregationResponse,
  ReviewAssignmentResponse,
  ReviewDecisionResponse,
} from '../types/api';

export const reviewApi = {
  getDashboard: async (): Promise<OfficerDashboardDto> => {
    const { data } = await axiosClient.get<OfficerDashboardDto>(
      API_ENDPOINTS.reviews.dashboard,
    );
    return data;
  },

  getPendingClaims: async (
    page = 0,
    size = 50,
  ): Promise<PagedResponse<ClaimResponse>> => {
    const { data } = await axiosClient.get<PagedResponse<ClaimResponse>>(
      API_ENDPOINTS.reviews.pending,
      { params: { page, size } },
    );
    return data;
  },

  getClaimDetails: async (
    claimIdOrNumber: string,
  ): Promise<ReviewAggregationResponse> => {
    const { data } = await axiosClient.get<ReviewAggregationResponse>(
      API_ENDPOINTS.reviews.details(claimIdOrNumber),
    );
    return data;
  },

  verifyPolicy: async (
    claimIdOrNumber: string,
    payload: PolicyReviewRequest,
  ): Promise<ReviewDecisionResponse> => {
    const { data } = await axiosClient.post<ReviewDecisionResponse>(
      API_ENDPOINTS.reviews.verifyPolicy(claimIdOrNumber),
      payload,
    );
    return data;
  },

  verifyDocuments: async (
    claimIdOrNumber: string,
    payload: DocumentReviewRequest,
  ): Promise<ReviewDecisionResponse> => {
    const { data } = await axiosClient.post<ReviewDecisionResponse>(
      API_ENDPOINTS.reviews.verifyDocuments(claimIdOrNumber),
      payload,
    );
    return data;
  },

  approveOrReject: async (
    claimIdOrNumber: string,
    payload: ApprovalDecisionRequest,
  ): Promise<ReviewDecisionResponse> => {
    const { data } = await axiosClient.post<ReviewDecisionResponse>(
      API_ENDPOINTS.reviews.approveOrReject(claimIdOrNumber),
      payload,
    );
    return data;
  },

  retryPaymentInitiation: async (
    claimIdOrNumber: string,
  ): Promise<ReviewDecisionResponse> => {
    const { data } = await axiosClient.post<ReviewDecisionResponse>(
      API_ENDPOINTS.reviews.retryPaymentInitiation(claimIdOrNumber),
    );
    return data;
  },

  getReviewHistory: async (
    claimIdOrNumber: string,
  ): Promise<ReviewDecisionResponse[]> => {
    const { data } = await axiosClient.get<ReviewDecisionResponse[]>(
      API_ENDPOINTS.reviews.history(claimIdOrNumber),
    );
    return data;
  },

  getMyAssignments: async (): Promise<ReviewAssignmentResponse[]> => {
    const { data } = await axiosClient.get<ReviewAssignmentResponse[]>(
      API_ENDPOINTS.reviews.assignments,
    );
    return data;
  },

  assignClaim: async (
    claimIdOrNumber: string,
    officerId?: string,
  ): Promise<ReviewAssignmentResponse> => {
    const { data } = await axiosClient.post<ReviewAssignmentResponse>(
      API_ENDPOINTS.reviews.assign(claimIdOrNumber),
      officerId ? { officerId } : {},
    );
    return data;
  },
};
