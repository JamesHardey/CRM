import apiClient from '../api/client';

const unwrapAnalyticsData = <T>(payload: any): T => (payload?.data ?? payload) as T;

export const analyticsService = {
    getDashboard: async (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params)}` : "";
        const { data } = await apiClient.get(`/analytics/dashboard${query}`);
        return unwrapAnalyticsData(data);
    },

    getRevenue: async (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params)}` : "";
        const { data } = await apiClient.get(`/analytics/revenue${query}`);
        return unwrapAnalyticsData(data);
    },

    getTopProducts: async (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params)}` : "";
        const { data } = await apiClient.get(`/analytics/top-products${query}`);
        return unwrapAnalyticsData(data);
    },

    getOrderTrends: async (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params)}` : "";
        const { data } = await apiClient.get(`/analytics/order-trends${query}`);
        return unwrapAnalyticsData(data);
    },

    getCustomerInsights: async (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params)}` : "";
        const { data } = await apiClient.get(`/analytics/customer-insights${query}`);
        return unwrapAnalyticsData(data);
    },

    getTopCustomers: async (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params)}` : "";
        const { data } = await apiClient.get(`/analytics/top-customers${query}`);
        return unwrapAnalyticsData(data);
    },

    getPlaceOfOrder: async (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params)}` : "";
        const { data } = await apiClient.get(`/analytics/place-of-order${query}`);
        return unwrapAnalyticsData(data);
    },

    getVatStats: async (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params)}` : "";
        const { data } = await apiClient.get(`/analytics/vat-stats${query}`);
        return unwrapAnalyticsData(data);
    }
};
