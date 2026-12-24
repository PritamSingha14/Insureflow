import { axiosClient } from './axiosClient';
import { API_ENDPOINTS } from './endpoints';
import type { UpdateProfileRequest, UserResponse } from '../types/api';

// Current user profile & session bootstrap endpoints.
export const userApi = {
  getMe: async (): Promise<UserResponse> => {
    const { data } = await axiosClient.get<UserResponse>(API_ENDPOINTS.users.me);
    return data;
  },

  updateMe: async (payload: UpdateProfileRequest): Promise<UserResponse> => {
    const { data } = await axiosClient.put<UserResponse>(
      API_ENDPOINTS.users.me,
      payload,
    );
    return data;
  },
};
