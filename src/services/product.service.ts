import apiClient from '../api/client';

const productService = {
  async getAll(params?: Record<string, string>) {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    const response = await apiClient.get(`/products${query}`);
    return response.data;
  },

  async getOne(id: string) {
    const response = await apiClient.get(`/products/${id}`);
    return response.data;
  },

  async create(data: unknown) {
    const response = await apiClient.post('/products', data);
    return response.data;
  },

  async getPresignedUrl(data: { fileName: string; fileType: string; fileSize: number; duration?: number }) {
    const response = await apiClient.post('/products/presigned-url', data);
    return response.data?.data || response.data;
  },

  async update(id: string, data: unknown) {
    const response = await apiClient.put(`/products/${id}`, data);
    return response.data;
  },

  async deleteProduct(id: string) {
    const response = await apiClient.delete(`/products/${id}`);
    return response.data;
  },

  async deleteProductImage(id: string, imageId: string) {
    const response = await apiClient.delete(`/products/${id}/images/${imageId}`);
    return response.data;
  }
};

export default productService;
