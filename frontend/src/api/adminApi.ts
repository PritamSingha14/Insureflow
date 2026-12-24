import { axiosClient } from './axiosClient';
import { API_ENDPOINTS } from './endpoints';
import type {
  CreateOfficerRequest,
  CreatePolicyRequest,
  OfficerResponse,
  PagedResponse,
  PolicyResponse,
  PolicyStatus,
  SystemSummaryResponse,
} from '../types/api';

export const adminApi = {
  getSystemSummary: async (): Promise<SystemSummaryResponse> => {
    const { data } = await axiosClient.get<SystemSummaryResponse>(
      API_ENDPOINTS.admin.systemSummary,
    );
    return data;
  },

  listOfficers: async (
    page = 0,
    size = 20,
  ): Promise<PagedResponse<OfficerResponse>> => {
    const { data } = await axiosClient.get<PagedResponse<OfficerResponse>>(
      API_ENDPOINTS.admin.officers,
      { params: { page, size, sortBy: 'createdAt', sortDir: 'desc' } },
    );
    return data;
  },

  createOfficer: async (
    payload: CreateOfficerRequest,
  ): Promise<OfficerResponse> => {
    const { data } = await axiosClient.post<OfficerResponse>(
      API_ENDPOINTS.admin.officers,
      payload,
    );
    return data;
  },

  updateOfficerStatus: async (
    officerId: string,
    enabled: boolean,
  ): Promise<OfficerResponse> => {
    const { data } = await axiosClient.patch<OfficerResponse>(
      API_ENDPOINTS.admin.officerStatus(officerId),
      { enabled },
    );
    return data;
  },

  listPolicies: async (
    page = 0,
    size = 20,
  ): Promise<PagedResponse<PolicyResponse>> => {
    const { data } = await axiosClient.get<PagedResponse<PolicyResponse>>(
      API_ENDPOINTS.admin.policies,
      { params: { page, size } },
    );
    return data;
  },

  createPolicy: async (payload: CreatePolicyRequest): Promise<PolicyResponse> => {
    const { data } = await axiosClient.post<PolicyResponse>(
      API_ENDPOINTS.admin.createPolicy,
      payload,
    );
    return data;
  },

  updatePolicyStatus: async (
    policyId: string,
    status: PolicyStatus,
  ): Promise<PolicyResponse> => {
    const { data } = await axiosClient.patch<PolicyResponse>(
      API_ENDPOINTS.admin.policyStatus(policyId),
      { status },
    );
    return data;
  },
};
