import { axiosClient } from './axiosClient';
import { API_ENDPOINTS } from './endpoints';
import type {
  IncidentType,
  PagedResponse,
  PolicyEligibilityResponse,
  PolicyResponse,
} from '../types/api';

export const policyApi = {
  getPolicy: async (policyId: string): Promise<PolicyResponse> => {
    const { data } = await axiosClient.get<PolicyResponse>(
      API_ENDPOINTS.policies.byId(policyId),
    );
    return data;
  },

  getCustomerPolicies: async (
    customerId: string,
    page = 0,
    size = 20,
  ): Promise<PagedResponse<PolicyResponse>> => {
    const { data } = await axiosClient.get<PagedResponse<PolicyResponse>>(
      API_ENDPOINTS.policies.byCustomer(customerId),
      { params: { page, size } },
    );
    return data;
  },

  checkEligibility: async (params: {
    policyId: string;
    incidentDate: string;
    incidentType: IncidentType;
    requestedAmount: number;
    customerId?: string;
  }): Promise<PolicyEligibilityResponse> => {
    const { policyId, ...query } = params;
    const { data } = await axiosClient.get<PolicyEligibilityResponse>(
      API_ENDPOINTS.policies.eligibility(policyId),
      { params: query },
    );
    return data;
  },
};
