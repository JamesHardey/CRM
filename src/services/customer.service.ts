import apiClient from '../api/client';

export interface CreateCustomerMeasurementsPayload {
    customer: {
        id?: string;
        name: string;
        phone: string;
        email?: string;
        gender?: string;
        address?: string;
        age?: number;
        status?: string;
    };
    measurements?: Record<string, string>;
    unit?: 'inch' | 'cm';
}

export const customerService = {
    getAll: async (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params)}` : "";
        const { data } = await apiClient.get(`/customers${query}`);
        return data;
    },
    getOne: async (id: string) => {
        const { data } = await apiClient.get(`/customers/${id}`);
        return data;
    },
    create: async (payload: any) => {
        const { data } = await apiClient.post('/customers', payload);
        return data;
    },
    createMeasurements: async (payload: CreateCustomerMeasurementsPayload) => {
        const { data } = await apiClient.post('/customers/measurements', payload);
        return data;
    },
    update: async (id: string, payload: any) => {
        const { data } = await apiClient.put(`/customers/${id}`, payload);
        return data;
    },
    delete: async (id: string) => {
        const { data } = await apiClient.delete(`/customers/${id}`);
        return data;
    },
    getStats: async () => {
        const { data } = await apiClient.get('/customers/stats');
        return data;
    }
};
