import { axiosClient } from './axiosClient';
import { API_ENDPOINTS } from './endpoints';
import type {
  AuthResponse,
  ChangePasswordRequest,
  LoginRequest,
  RegisterRequest,
} from '../types/api';

// Authentication service backed by Redis HTTP sessions (INSUREFLOW_SESSION cookie).
export const authApi = {
  register: async (payload: RegisterRequest): Promise<AuthResponse> => {
    const { data } = await axiosClient.post<AuthResponse>(
      API_ENDPOINTS.auth.register,
      payload,
    );
    return data;
  },

  login: async (payload: LoginRequest): Promise<AuthResponse> => {
    const { data } = await axiosClient.post<AuthResponse>(
      API_ENDPOINTS.auth.login,
      payload,
    );
    return data;
  },

  logout: async (): Promise<{ message: string }> => {
    const { data } = await axiosClient.post<{ message: string }>(
      API_ENDPOINTS.auth.logout,
    );
    return data;
  },

  changePassword: async (
    payload: ChangePasswordRequest,
  ): Promise<{ message: string }> => {
    const { data } = await axiosClient.post<{ message: string }>(
      API_ENDPOINTS.auth.changePassword,
      payload,
    );
    return data;
  },
};
