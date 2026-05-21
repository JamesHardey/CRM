import apiClient from '../api/client';
import { MeasurementField } from '../utils/measurement-fields';

export interface MeasurementResponse {
  id: string;
  customer?: {
    id?: string;
    name?: string;
    gender?: string;
    phone?: string;
    email?: string;
    status?: string;
    age?: number;
    address?: string;
  };
  measurements: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
}

interface MeasurementApiEnvelope {
  data?: {
    measurement?: MeasurementResponse;
    measurements?: MeasurementResponse[];
    rows?: MeasurementResponse[];
    count?: number;
  };
  measurements?: MeasurementResponse[];
  rows?: MeasurementResponse[];
  count?: number;
  pagination?: Partial<PaginatedMeasurementResponse["pagination"]>;
  meta?: Partial<PaginatedMeasurementResponse["pagination"]>;
}

export interface PaginatedMeasurementResponse {
  measurements: MeasurementResponse[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export interface MeasurementFieldResponse {
  fields: MeasurementField[];
}

const measurementService = {
  async getAll(params?: Record<string, string>): Promise<PaginatedMeasurementResponse> {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    const response = await apiClient.get<MeasurementApiEnvelope>(`/measurements${query}`);
    const payload = response.data?.data || response.data;
    
    const measurements = payload?.rows || payload?.measurements || [];
    const total = payload?.count !== undefined
      ? payload.count
      : response.data?.pagination?.total || response.data?.meta?.total || measurements.length;

    return {
      ...payload,
      measurements,
      pagination: {
        total,
        page: parseInt(params?.page || '1'),
        limit: parseInt(params?.limit || '20'),
        pages: Math.ceil(total / parseInt(params?.limit || '20')),
        ...(response.data?.pagination || response.data?.meta || {}),
      },
    };
  },

  async getOne(id: string, params?: Record<string, string>): Promise<MeasurementResponse> {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    const response = await apiClient.get<MeasurementApiEnvelope>(`/measurements/${id}${query}`);
    const payload = response.data?.data || response.data;
    return (
      (payload as MeasurementApiEnvelope["data"] | undefined)?.measurement ||
      (payload as unknown as MeasurementResponse)
    );
  },

  async getFields(params?: Record<string, string>): Promise<MeasurementFieldResponse> {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    const response = await apiClient.get(`/measurements/fields${query}`);
    const payload = response.data?.data || response.data;
    return {
      fields: payload?.fields || [],
    };
  },

  async create(data: any) {
    const response = await apiClient.post('/measurements', data);
    return response.data;
  },

  async update(id: string, data: any) {
    const response = await apiClient.put(`/measurements/${id}`, data);
    return response.data;
  },

  async deleteMeasurement(id: string) {
    const response = await apiClient.delete(`/measurements/${id}`);
    return response.data;
  }
};

export default measurementService;
