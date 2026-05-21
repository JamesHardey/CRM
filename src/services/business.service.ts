import apiClient from '../api/client';
import { useAuthStore } from '../stores/auth.store';

const businessService = {
  async getOne(id?: string) {
    const bizId = id || useAuthStore.getState().user?.businessId;
    if (!bizId) throw new Error("Business ID is required");
    const response = await apiClient.get(`/businesses/${bizId}`);
    return response.data;
  },

  async update(data: Record<string, unknown>, id?: string) {
    const bizId = id || useAuthStore.getState().user?.businessId;
    if (!bizId) throw new Error("Business ID is required");
    const { bannerImageUri: _bannerImageUri, ...payload } = data;
    const response = await apiClient.put(`/businesses/${bizId}`, payload);
    return response.data;
  }
};

export default businessService;
