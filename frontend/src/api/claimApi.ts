import { axiosClient } from './axiosClient';
import { API_ENDPOINTS } from './endpoints';
import type {
  ClaimResponse,
  ClaimStatusHistoryResponse,
  ClaimTrackingResponse,
  CreateClaimRequest,
  PagedResponse,
} from '../types/api';

export const claimApi = {
  createClaim: async (payload: CreateClaimRequest): Promise<ClaimResponse> => {
    const { data } = await axiosClient.post<ClaimResponse>(
      API_ENDPOINTS.claims.create,
      payload,
    );
    return data;
  },

  submitDraft: async (claimId: string): Promise<ClaimResponse> => {
    const { data } = await axiosClient.post<ClaimResponse>(
      API_ENDPOINTS.claims.submitDraft(claimId),
    );
    return data;
  },

  getClaim: async (claimIdOrNumber: string): Promise<ClaimResponse> => {
    const { data } = await axiosClient.get<ClaimResponse>(
      API_ENDPOINTS.claims.byId(claimIdOrNumber),
    );
    return data;
  },

  getCustomerClaims: async (
    customerId: string,
    page = 0,
    size = 50,
  ): Promise<PagedResponse<ClaimResponse>> => {
    const { data } = await axiosClient.get<PagedResponse<ClaimResponse>>(
      API_ENDPOINTS.claims.byCustomer(customerId),
      { params: { page, size } },
    );
    return data;
  },

  getTracking: async (
    claimIdOrNumber: string,
  ): Promise<ClaimTrackingResponse> => {
    const { data } = await axiosClient.get<ClaimTrackingResponse>(
      API_ENDPOINTS.claims.tracking(claimIdOrNumber),
    );
    return data;
  },

  getHistory: async (
    claimIdOrNumber: string,
  ): Promise<ClaimStatusHistoryResponse[]> => {
    const { data } = await axiosClient.get<ClaimStatusHistoryResponse[]>(
      API_ENDPOINTS.claims.history(claimIdOrNumber),
    );
    return data;
  },
};
