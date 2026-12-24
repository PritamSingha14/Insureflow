import { axiosClient } from './axiosClient';
import { API_ENDPOINTS } from './endpoints';
import type { PaymentResponse, ProcessPaymentRequest } from '../types/api';

export const paymentApi = {
  getByClaim: async (claimIdOrNumber: string): Promise<PaymentResponse> => {
    const { data } = await axiosClient.get<PaymentResponse>(
      API_ENDPOINTS.payments.byClaim(claimIdOrNumber),
    );
    return data;
  },

  getById: async (paymentId: string): Promise<PaymentResponse> => {
    const { data } = await axiosClient.get<PaymentResponse>(
      API_ENDPOINTS.payments.byId(paymentId),
    );
    return data;
  },

  processPayment: async (
    paymentId: string,
    payload: ProcessPaymentRequest = { simulateFailure: false },
  ): Promise<PaymentResponse> => {
    const { data } = await axiosClient.post<PaymentResponse>(
      API_ENDPOINTS.payments.process(paymentId),
      payload,
    );
    return data;
  },

  retryPayment: async (
    paymentId: string,
    payload: ProcessPaymentRequest = { simulateFailure: false },
  ): Promise<PaymentResponse> => {
    const { data } = await axiosClient.post<PaymentResponse>(
      API_ENDPOINTS.payments.retry(paymentId),
      payload,
    );
    return data;
  },
};
