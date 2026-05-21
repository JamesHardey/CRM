import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import measurementService, {
  MeasurementFieldResponse,
  MeasurementResponse,
  PaginatedMeasurementResponse,
} from '../services/measurement.service';
import {
  getMeasurementFieldFallbacks,
  mergeMeasurementFields,
} from '../utils/measurement-fields';

export function useMeasurements(params?: Record<string, string>, enabled = true) {
  return useQuery<PaginatedMeasurementResponse>({
    queryKey: ['measurements', params],
    queryFn: async () => {
      return await measurementService.getAll(params);
    },
    enabled,
    staleTime: 1000 * 60,
  });
}

export function useMeasurement(id: string, params?: Record<string, string>) {
  return useQuery<MeasurementResponse>({
    queryKey: ['measurements', id, params],
    queryFn: async () => {
      return await measurementService.getOne(id, params);
    },
    enabled: !!id,
    staleTime: 1000 * 60,
  });
}

export function useMeasurementFields(gender?: string) {
  return useQuery<MeasurementFieldResponse>({
    queryKey: ['measurement-fields'],
    queryFn: async () => {
      const fallbackFields = getMeasurementFieldFallbacks();
      try {
        const response = await measurementService.getFields();
        return {
          ...response,
          fields: mergeMeasurementFields(response.fields, fallbackFields),
        };
      } catch {
        return { fields: fallbackFields };
      }
    },
    staleTime: 1000 * 60,
  });
}

export function useCreateMeasurement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => measurementService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['measurements'] });
      queryClient.invalidateQueries({ queryKey: ['measurement-fields'] });
      queryClient.invalidateQueries({ queryKey: ['customer'] });
    },
  });
}

export function useUpdateMeasurement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => measurementService.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['measurements'] });
      queryClient.invalidateQueries({ queryKey: ['measurements', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['measurement-fields'] });
      queryClient.invalidateQueries({ queryKey: ['customer'] });
    },
  });
}

export function useDeleteMeasurement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => measurementService.deleteMeasurement(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['measurements'] });
      queryClient.invalidateQueries({ queryKey: ['customer'] });
    },
  });
}
