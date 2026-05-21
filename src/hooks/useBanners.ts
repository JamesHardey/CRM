import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import bannerService from '../services/banner.service';
import { useAuthStore } from '../stores/auth.store';

const normalizeBanner = (input: any) => {
  const raw = input?.data?.banner || input?.banner || input?.data || input;

  if (!raw) {
    return null;
  }

  return {
    id: raw.id || '',
    imageUrl: raw.imageUrl || raw.url || '',
    businessName: raw.businessName || '',
  };
};

export function useBusinessBanner() {
  const businessId = useAuthStore((state) => state.user?.businessId);

  return useQuery({
    queryKey: ['business-banner', businessId || 'current'],
    queryFn: async () => {
      try {
        const response = await bannerService.getByBusiness(
          businessId || undefined,
        );
        return normalizeBanner(response);
      } catch (error) {
        if (
          axios.isAxiosError(error) &&
          error.response?.status === 404
        ) {
          return null;
        }

        throw error;
      }
    },
    enabled: !!businessId,
    retry: false,
  });
}

export function useCreateBanner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: bannerService.create,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['business-banner'] });
    },
  });
}

export function useUpdateBanner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { businessName?: string; bannerImageUri?: string; imageUrl?: string } }) =>
      bannerService.update(id, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['business-banner'] });
    },
  });
}

export function useDeleteBanner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => bannerService.delete(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['business-banner'] });
    },
  });
}
