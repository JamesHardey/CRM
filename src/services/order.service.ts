import apiClient from '../api/client';
import { OrderItem } from '../types/order.types';

export interface CreateOrderPayload {
    customer:
        | { id: string }
        | {
            name?: string;
            email?: string;
            phone?: string;
            address?: string;
            gender?: string;
        };
    items: Array<{
        id?: string;
        productId?: string;
        name?: string;
        description?: string;
        quantity: number;
        price?: number;
        unitPrice?: number;
        fabricName?: string;
        fabricPrice?: number;
        costItems?: unknown[];
        costMethod?: string;
    }>;
    materials?: Array<{
        materialId: string;
        quantityUsed: number;
    }>;
    totalAmount: number;
    shippingCost?: number;
    vatOrTax?: number;
    taxRate?: number;
    notes?: string;
    deliveryDate?: string | null;
    orderDate?: string | null;
    orderSource?: string;
    orderSourceCustom?: string;
    currency?: string;
    unit?: string;
    advancePayment?: number;
    paymentDate?: string;
    measurements?: Record<string, string> | { id: string; [key: string]: unknown };
}

export const orderService = {
    getAll: async (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params)}` : "";
        const { data } = await apiClient.get(`/orders${query}`);
        return data;
    },
    getCustomerOrders: async (customerId: string, page = 0) => {
        const { data } = await apiClient.get(`/customers/${customerId}/orders?page=${page}`);
        return data;
    },
    getOne: async (id: string) => {
        const { data } = await apiClient.get(`/orders/${id}`);
        return data;
    },
    getStats: async () => {
        const { data } = await apiClient.get("/orders/stats");
        return data;
    },
    create: async (payload: CreateOrderPayload) => {
        const { data } = await apiClient.post('/orders', payload);
        return data;
    },
    update: async (id: string, payload: Partial<OrderItem> | Record<string, unknown>) => {
        const { data } = await apiClient.put(`/orders/${id}`, payload);
        return data;
    },
    deleteOrder: async (id: string) => {
        const { data } = await apiClient.delete(`/orders/${id}`);
        return data;
    }
};
