import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  customerService,
  CreateCustomerMeasurementsPayload,
} from "../services/customer.service";
import { normalizeCustomer } from "../utils/domain-normalizers";
import { CustomerItem } from "../types/domain.types";

export function useCustomers(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["customers", params],
    queryFn: async () => {
      const response: any = await customerService.getAll(params);
      const payload = response?.data || response;
      const rawCustomers = Array.isArray(payload?.customers)
        ? payload.customers
        : Array.isArray(payload)
          ? payload
          : [];
      const customers = rawCustomers
        .map((item: unknown) => normalizeCustomer(item))
        .filter((item: CustomerItem | null): item is CustomerItem => item !== null);

      return {
        ...response,
        data: {
          ...payload,
          customers,
        },
      };
    },
  });
}

export function useCustomer(id: string) {
  return useQuery({
    queryKey: ["customer", id],
    queryFn: async () => {
      const response: any = await customerService.getOne(id);
      const payload = response?.data || response;

      return {
        ...response,
        customer: normalizeCustomer(payload?.customer || response?.customer),
      };
    },
    enabled: !!id,
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: unknown) => customerService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });
}

export function useCreateCustomerMeasurements() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCustomerMeasurementsPayload) =>
      customerService.createMeasurements(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["measurements"] });
      queryClient.invalidateQueries({ queryKey: ["measurement-fields"] });

      if (variables.customer.id) {
        queryClient.invalidateQueries({
          queryKey: ["customer", variables.customer.id],
        });
      }
    },
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: unknown }) =>
      customerService.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({
        queryKey: ["customer", variables.id],
      });
    },
  });
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => customerService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });
}
