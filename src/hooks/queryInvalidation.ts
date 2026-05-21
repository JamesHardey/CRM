import { QueryClient } from "@tanstack/react-query";

const ANALYTICS_QUERY_KEYS = [
  "revenue",
  "topProducts",
  "orderTrends",
  "customerInsights",
  "topCustomers",
  "vatStats",
  "placeOfOrder",
  "analyticsDashboard",
] as const;

export async function invalidateAnalyticsQueries(queryClient: QueryClient) {
  await Promise.all(
    ANALYTICS_QUERY_KEYS.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey: [queryKey] }),
    ),
  );
}

export async function invalidateOrderContexts(
  queryClient: QueryClient,
  options?: {
    orderId?: string;
    customerId?: string;
    invoiceId?: string;
  },
) {
  const tasks = [
    queryClient.invalidateQueries({ queryKey: ["orders"] }),
    queryClient.invalidateQueries({ queryKey: ["orderStats"] }),
    queryClient.invalidateQueries({ queryKey: ["payments"] }),
    queryClient.invalidateQueries({ queryKey: ["customers"] }),
    queryClient.invalidateQueries({ queryKey: ["customer"] }),
    queryClient.invalidateQueries({ queryKey: ["customerOrders"] }),
    queryClient.invalidateQueries({ queryKey: ["invoices"] }),
    queryClient.invalidateQueries({ queryKey: ["invoice"] }),
    queryClient.invalidateQueries({ queryKey: ["materials"] }),
    queryClient.invalidateQueries({ queryKey: ["material"] }),
    queryClient.invalidateQueries({ queryKey: ["inventory-stats"] }),
    queryClient.invalidateQueries({ queryKey: ["stock-movements"] }),
    queryClient.invalidateQueries({ queryKey: ["inventory-alerts"] }),
    invalidateAnalyticsQueries(queryClient),
  ];

  if (options?.orderId) {
    tasks.push(
      queryClient.invalidateQueries({ queryKey: ["order", options.orderId] }),
    );
  }

  if (options?.customerId) {
    tasks.push(
      queryClient.invalidateQueries({
        queryKey: ["customer", options.customerId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["customerOrders", options.customerId],
      }),
    );
  }

  if (options?.invoiceId) {
    tasks.push(
      queryClient.invalidateQueries({
        queryKey: ["invoice", options.invoiceId],
      }),
    );
  }

  await Promise.all(tasks);
}
