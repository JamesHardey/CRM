import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orderService } from "../services/order.service";
import { OrderItem } from "../types/order.types";
import { normalizeOrder } from "../utils/order-normalizers";
import type { CreateOrderPayload } from "../services/order.service";
import { invalidateOrderContexts } from "./queryInvalidation";

export function useOrders(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["orders", params],
    queryFn: async () => {
      const response: any = await orderService.getAll(params);
      const payload = response?.data || response;
      const rawOrders = Array.isArray(payload?.orders)
        ? payload.orders
        : Array.isArray(payload)
          ? payload
          : [];

      return {
        ...response,
        data: payload,
        orders: rawOrders
          .map((item: unknown) => normalizeOrder(item))
          .filter((item: OrderItem | null): item is OrderItem => item !== null),
        pagination: payload?.pagination,
      };
    },
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ["order", id],
    queryFn: async () => {
      const response: any = await orderService.getOne(id);
      const payload = response?.data || response;

      return {
        ...response,
        data: payload,
        order: normalizeOrder(payload?.order || response?.order || payload),
      };
    },
    enabled: !!id,
  });
}

export function useCustomerOrders(customerId: string, page = 0) {
  return useQuery({
    queryKey: ["customerOrders", customerId, page],
    queryFn: () => orderService.getCustomerOrders(customerId, page),
    enabled: !!customerId,
  });
}

export function useOrderStats() {
  return useQuery({
    queryKey: ["orderStats"],
    queryFn: () => orderService.getStats(),
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateOrderPayload) => orderService.create(data),
    onSuccess: (response: any) => {
      const payload = response?.data || response;
      const orderId = payload?.order?.id || response?.order?.id;
      const customerId =
        payload?.order?.customerId || response?.order?.customerId;

      return invalidateOrderContexts(queryClient, {
        orderId,
        customerId,
      });
    },
  });
}

export function useUpdateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: unknown }) =>
      orderService.update(id, data),
    onSuccess: (response: any, variables) => {
      const payload = response?.data || response;
      const customerId =
        payload?.order?.customerId || response?.order?.customerId;

      return invalidateOrderContexts(queryClient, {
        orderId: variables.id,
        customerId,
      });
    },
  });
}

export function useDeleteOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => orderService.deleteOrder(id),
    onSuccess: (_response: any, id) => {
      return invalidateOrderContexts(queryClient, {
        orderId: id,
      });
    },
  });
}
