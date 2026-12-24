import axios, { AxiosError } from 'axios';
import type { ApiErrorResponse } from '../types/api';

// Single gateway entry point; browser carries the Redis INSUREFLOW_SESSION cookie automatically.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Required so browser sends and stores Redis session cookies
  timeout: 20000,
});

// Callback invoked when a protected call receives 401 so AuthContext can clear stale user state
let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

axiosClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || '';

    // Do not clear auth state when checking /api/users/me on bootstrap or failing /api/auth/login
    const isBootstrapOrLogin =
      reqUrl.includes('/api/users/me') || reqUrl.includes('/api/auth/login');

    if (status === 401 && !isBootstrapOrLogin && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  },
);

export interface NormalizedApiError {
  status: number;
  errorCode: string;
  message: string;
  validationErrors?: Record<string, string>;
}

// Extracts safe, user-friendly messages from backend ErrorResponse JSON or network failures.
export function extractApiError(error: unknown): NormalizedApiError {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const resp = error.response;
    if (!resp) {
      return {
        status: 0,
        errorCode: 'NETWORK_ERROR',
        message: 'Unable to reach InsureFlow API Gateway. Verify backend services are running.',
      };
    }

    const data = resp.data;
    if (data && typeof data === 'object' && 'message' in data) {
      return {
        status: resp.status,
        errorCode: data.errorCode || `HTTP_${resp.status}`,
        message: data.message,
        validationErrors: data.validationErrors,
      };
    }

    if (resp.status === 403) {
      return {
        status: 403,
        errorCode: 'ACCESS_DENIED',
        message: 'You do not have permission to perform this action.',
      };
    }

    if (resp.status === 401) {
      return {
        status: 401,
        errorCode: 'UNAUTHORIZED',
        message: 'Your session expired or is invalid. Please sign in again.',
      };
    }

    return {
      status: resp.status,
      errorCode: `HTTP_${resp.status}`,
      message: `Request failed with status ${resp.status}.`,
    };
  }

  return {
    status: 500,
    errorCode: 'UNKNOWN_ERROR',
    message: 'Something unexpected happened. Please try again.',
  };
}
