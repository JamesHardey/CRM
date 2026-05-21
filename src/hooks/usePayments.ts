import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { OrderPaymentItem } from "../types/payment.types";
import { paymentService } from "../services/payment.service";
import { normalizePayment } from "../utils/payment-normalizers";
import { invalidateOrderContexts } from "./queryInvalidation";

export function usePayments(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["payments", params],
    queryFn: async () => {
      const response: any = await paymentService.getAll(params);
      const payload = response?.data || response;
      const rawPayments = Array.isArray(payload?.payments)
        ? payload.payments
        : Array.isArray(payload)
          ? payload
          : [];

      return {
        ...response,
        data: payload,
        payments: rawPayments
          .map((item: unknown) => normalizePayment(item))
          .filter(
            (item: OrderPaymentItem | null): item is OrderPaymentItem =>
              item !== null,
          ),
      };
    },
  });
}

export function useCreatePayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Parameters<typeof paymentService.create>[0]) =>
      paymentService.create(data),
    onSuccess: (response: any, variables) => {
      const payload = response?.data || response;
      const orderId =
        payload?.payment?.orderId ||
        response?.payment?.orderId ||
        variables.orderId;
      const customerId =
        payload?.payment?.order?.customerId ||
        response?.payment?.order?.customerId;

      return invalidateOrderContexts(queryClient, {
        orderId,
        customerId,
      });
    },
  });
}

export function useUpdatePayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Parameters<typeof paymentService.update>[1];
    }) => paymentService.update(id, data),
    onSuccess: (response: any, variables) => {
      const payload = response?.data || response;
      const orderId =
        payload?.payment?.orderId ||
        response?.payment?.orderId ||
        payload?.orderId;
      const customerId =
        payload?.payment?.order?.customerId ||
        response?.payment?.order?.customerId;

      return invalidateOrderContexts(queryClient, {
        orderId,
        customerId,
      });
    },
  });
}
