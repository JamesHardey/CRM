import apiClient from '../api/client';

export const affiliateService = {
  apply: async () => {
    const { data } = await apiClient.post('/affiliates/apply');
    return data;
  },

  getReferrals: async (page = 1) => {
    const { data } = await apiClient.get(`/affiliates/referrals?page=${page}`);
    return data;
  },

  validate: async (code: string) => {
    const { data } = await apiClient.get(`/affiliates/validate?code=${code}`);
    return data;
  },

  respond: async (payload: { action: "accept" | "reject" }) => {
    const { data } = await apiClient.post('/affiliates/respond', payload);
    return data;
  }
};
