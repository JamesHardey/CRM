import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { invoiceService } from "../services/invoice.service";
import { invalidateOrderContexts } from "./queryInvalidation";

const getPayload = (response: any) => response?.data ?? response;

const getInvoiceFromResponse = (response: any) => {
  const payload = getPayload(response);
  return payload?.invoice ?? response?.invoice ?? payload;
};

const getInvoicesFromResponse = (response: any) => {
  const payload = getPayload(response);

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.invoices)) {
    return payload.invoices;
  }

  if (Array.isArray(response?.invoices)) {
    return response.invoices;
  }

  return [];
};

export function useInvoices(params?: Record<string, string>, enabled = true) {
  return useQuery({
    queryKey: ["invoices", params],
    queryFn: async () => {
      const response = await invoiceService.getAll(params);
      const payload = getPayload(response);

      return {
        ...response,
        data: payload,
        invoices: getInvoicesFromResponse(response),
        meta: response?.meta ?? payload?.meta,
        pagination: response?.pagination ?? payload?.pagination ?? response?.meta,
      };
    },
    enabled,
  });
}

export function useInvoice(id: string) {
  return useQuery({
    queryKey: ["invoice", id],
    queryFn: async () => {
      const response = await invoiceService.getOne(id);
      const payload = getPayload(response);

      return {
        ...response,
        data: payload,
        invoice: getInvoiceFromResponse(response),
      };
    },
    enabled: !!id,
  });
}

export function useCreateInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: unknown) => invoiceService.create(data),
    onSuccess: (response: any) => {
      const invoice = getInvoiceFromResponse(response);
      return invalidateOrderContexts(queryClient, {
        invoiceId: invoice?.id,
        orderId: invoice?.orderId,
      });
    },
  });
}

export function useUpdateInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: unknown }) =>
      invoiceService.update(id, data),
    onSuccess: (response: any, variables) => {
      const invoice = getInvoiceFromResponse(response);

      return invalidateOrderContexts(queryClient, {
        invoiceId: variables.id,
        orderId: invoice?.orderId,
      });
    },
  });
}

export function useDeleteInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => invoiceService.delete(id),
    onSuccess: () => {
      return invalidateOrderContexts(queryClient);
    },
  });
}
