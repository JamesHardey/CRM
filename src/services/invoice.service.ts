import apiClient, { API_BASE_URL } from '../api/client';

export const invoiceService = {
    getAll: async (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params)}` : "";
        const { data } = await apiClient.get(`/invoices${query}`);
        return data;
    },
    getOne: async (id: string) => {
        const { data } = await apiClient.get(`/invoices/${id}`);
        return data;
    },
    create: async (payload: any) => {
        const { data } = await apiClient.post('/invoices', payload);
        return data;
    },
    update: async (id: string, payload: any) => {
        const { data } = await apiClient.put(`/invoices/${id}`, payload);
        return data;
    },
    delete: async (id: string) => {
        const { data } = await apiClient.delete(`/invoices/${id}`);
        return data;
    },
    getPdfUrl: (id: string) => `${API_BASE_URL}/invoices/${id}/pdf`
};
