import apiClient from '../api/client';
import { PaymentStatusValue } from '../types/payment.types';

export interface CreatePaymentPayload {
    orderId: string;
    amount: number;
    status: PaymentStatusValue;
    paymentDate?: string;
}

export interface UpdatePaymentPayload {
    amount?: number;
    status?: PaymentStatusValue;
    paymentDate?: string;
}

export const paymentService = {
    create: async (payload: CreatePaymentPayload) => {
        const { data } = await apiClient.post('/payments', payload);
        return data;
    },
    getAll: async (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params)}` : "";
        const { data } = await apiClient.get(`/payments${query}`);
        return data;
    },
    getOne: async (id: string) => {
        const { data } = await apiClient.get(`/payments/${id}`);
        return data;
    },
    update: async (id: string, payload: UpdatePaymentPayload) => {
        const { data } = await apiClient.put(`/payments/${id}`, payload);
        return data;
    },
};
