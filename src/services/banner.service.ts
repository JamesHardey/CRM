import apiClient from '../api/client';
import { useAuthStore } from '../stores/auth.store';
import { getBannerUploadPayload } from '../utils/banner-media';

const bannerService = {
  async getByBusiness(businessId?: string) {
    const bizId = businessId || useAuthStore.getState().user?.businessId;
    if (!bizId) throw new Error('Business ID is required');
    const response = await apiClient.get(`/banners/${bizId}`);
    return response.data;
  },

  async getPresignedUrl(data: { fileName: string; fileType: string; fileSize: number }) {
    const response = await apiClient.post('/banners/presigned-url', data);
    return response.data?.data || response.data;
  },

  async create(data: { businessName?: string; bannerImageUri: string }) {
    const { fileBlob, fileName, mimeType } = await getBannerUploadPayload(
      data.bannerImageUri,
    );
    const uploadTarget = await bannerService.getPresignedUrl({
      fileName,
      fileType: mimeType,
      fileSize: fileBlob.size,
    });

    const uploadResponse = await fetch(uploadTarget.url, {
      method: 'PUT',
      headers: {
        'Content-Type': mimeType,
      },
      body: fileBlob,
    });

    if (!uploadResponse.ok) {
      throw new Error('Failed to upload banner image.');
    }

    const response = await apiClient.post('/banners', {
      businessName: data.businessName,
      imageUrl: uploadTarget.publicUrl,
    });

    return response.data;
  },

  async update(id: string, data: { businessName?: string; bannerImageUri?: string; imageUrl?: string }) {
    let imageUrl = data.imageUrl;

    if (data.bannerImageUri) {
      const { fileBlob, fileName, mimeType } = await getBannerUploadPayload(
        data.bannerImageUri,
      );
      const uploadTarget = await bannerService.getPresignedUrl({
        fileName,
        fileType: mimeType,
        fileSize: fileBlob.size,
      });

      const uploadResponse = await fetch(uploadTarget.url, {
        method: 'PUT',
        headers: {
          'Content-Type': mimeType,
        },
        body: fileBlob,
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload banner image.');
      }

      imageUrl = uploadTarget.publicUrl;
    }

    const response = await apiClient.put(`/banners/${id}`, {
      businessName: data.businessName,
      imageUrl,
    });

    return response.data;
  },

  async delete(id: string) {
    const response = await apiClient.delete(`/banners/${id}`);
    return response.data;
  },
};

export default bannerService;
