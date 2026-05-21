import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { analyticsService } from "../services/analytics.service";
import { orderService } from "../services/order.service";
import { getStartDate } from "../utils/analytics-helpers";
import { useCurrencyStore } from "../stores/currency.store";

const buildAnalyticsParams = (
    period: string,
    refreshTimestamp: number,
    currency?: string,
    startDate?: string,
    endDate?: string,
    options?: {
        limit?: number;
        requireCurrency?: boolean;
    },
) => {
    if (options?.requireCurrency && !currency) {
        throw new Error("Currency is required for this analytics request");
    }

    const params: Record<string, string> = {
        _t: refreshTimestamp.toString(),
    };

    if (options?.limit) {
        params.limit = options.limit.toString();
    }

    if (period === "custom" && startDate && endDate) {
        params.startDate = startDate;
        params.endDate = endDate;
    } else {
        params.startDate = getStartDate(period);
        params.endDate = new Date().toISOString();
    }

    if (currency) {
        params.currency = currency;
    }

    return params;
};

export function useRevenue(
    period: string,
    refreshTimestamp: number,
    startDate?: string,
    endDate?: string,
    enabled: boolean = true,
) {
    const { currentCurrency } = useCurrencyStore();

    return useQuery({
        queryKey: ["revenue", period, refreshTimestamp, currentCurrency, startDate, endDate],
        queryFn: async () => {
            const result: any = await analyticsService.getRevenue(
                buildAnalyticsParams(period, refreshTimestamp, currentCurrency, startDate, endDate, {
                    requireCurrency: true,
                }),
            );
            return result.analytics || [];
        },
        enabled: enabled && !!currentCurrency,
    });
}

export function useTopProducts(
    period: string,
    refreshTimestamp: number,
    startDate?: string,
    endDate?: string,
    enabled: boolean = true,
) {
    const { currentCurrency } = useCurrencyStore();

    return useQuery({
        queryKey: ["topProducts", period, refreshTimestamp, currentCurrency, startDate, endDate],
        queryFn: async () => {
            const result: any = await analyticsService.getTopProducts(
                buildAnalyticsParams(period, refreshTimestamp, currentCurrency, startDate, endDate, {
                    limit: 5,
                    requireCurrency: true,
                }),
            );
            return result.topProducts || [];
        },
        enabled: enabled && !!currentCurrency,
    });
}

export function useOrderTrends(
    period: string,
    refreshTimestamp: number,
    startDate?: string,
    endDate?: string,
    enabled: boolean = true,
) {
    const { currentCurrency } = useCurrencyStore();

    return useQuery({
        queryKey: ["orderTrends", period, refreshTimestamp, currentCurrency, startDate, endDate],
        queryFn: async () => {
            const result: any = await analyticsService.getOrderTrends(
                buildAnalyticsParams(period, refreshTimestamp, currentCurrency, startDate, endDate),
            );
            return result.trends || [];
        },
        enabled,
    });
}

export function useCustomerInsights(
    period: string,
    refreshTimestamp: number,
    startDate?: string,
    endDate?: string,
    enabled: boolean = true,
) {
    const { currentCurrency } = useCurrencyStore();

    return useQuery({
        queryKey: ["customerInsights", period, refreshTimestamp, currentCurrency, startDate, endDate],
        queryFn: async () => {
            const result: any = await analyticsService.getCustomerInsights(
                buildAnalyticsParams(period, refreshTimestamp, currentCurrency, startDate, endDate),
            );
            return {
                activeCustomers: Number(result?.activeCustomers) || 0,
                newCustomersThisMonth: Number(result?.newCustomersThisMonth) || 0,
                avgOrderValue: Number(result?.avgOrderValue) || 0,
            };
        },
        enabled,
    });
}

export function useTopCustomers(
    period: string,
    refreshTimestamp: number,
    startDate?: string,
    endDate?: string,
    enabled: boolean = true,
) {
    const { currentCurrency } = useCurrencyStore();

    return useQuery({
        queryKey: ["topCustomers", period, refreshTimestamp, currentCurrency, startDate, endDate],
        queryFn: async () => {
            const result: any = await analyticsService.getTopCustomers(
                buildAnalyticsParams(period, refreshTimestamp, currentCurrency, startDate, endDate, {
                    limit: 5,
                    requireCurrency: true,
                }),
            );
            return result.topCustomers || [];
        },
        enabled: enabled && !!currentCurrency,
    });
}

export function useVatStats(
    period: string,
    refreshTimestamp: number,
    startDate?: string,
    endDate?: string,
    enabled: boolean = true,
) {
    const { currentCurrency } = useCurrencyStore();

    return useQuery({
        queryKey: ["vatStats", period, refreshTimestamp, currentCurrency, startDate, endDate],
        queryFn: async () => {
            const result: any = await analyticsService.getVatStats(
                buildAnalyticsParams(period, refreshTimestamp, currentCurrency, startDate, endDate, {
                    requireCurrency: true,
                }),
            );
            return result.vatStats || { totalVat: 0 };
        },
        enabled: enabled && !!currentCurrency,
    });
}

export function usePlaceOfOrder(
    period: string,
    refreshTimestamp: number,
    startDate?: string,
    endDate?: string,
    enabled: boolean = true,
) {
    const { currentCurrency } = useCurrencyStore();

    return useQuery({
        queryKey: ["placeOfOrder", period, refreshTimestamp, currentCurrency, startDate, endDate],
        queryFn: async () => {
            const result: any = await analyticsService.getPlaceOfOrder(
                buildAnalyticsParams(period, refreshTimestamp, currentCurrency, startDate, endDate, {
                    limit: 5,
                }),
            );
            return result.placeOfOrder || [];
        },
        enabled,
    });
}

export function useCreateSaleEntry() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ orderData }: any) => {
            return orderService.create(orderData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["revenue"] });
            queryClient.invalidateQueries({ queryKey: ["orders"] });
            queryClient.invalidateQueries({ queryKey: ["topProducts"] });
            queryClient.invalidateQueries({ queryKey: ["orderTrends"] });
            queryClient.invalidateQueries({ queryKey: ["analyticsDashboard"] });
            queryClient.invalidateQueries({ queryKey: ["customerInsights"] });
            queryClient.invalidateQueries({ queryKey: ["topCustomers"] });
            queryClient.invalidateQueries({ queryKey: ["vatStats"] });
            queryClient.invalidateQueries({ queryKey: ["placeOfOrder"] });
        },
    });
}

export function useAnalyticsDashboard(
    period: string,
    refreshTimestamp: number,
    startDate?: string,
    endDate?: string,
    enabled: boolean = true,
) {
    const { currentCurrency } = useCurrencyStore();

    return useQuery({
        queryKey: ["analyticsDashboard", period, refreshTimestamp, currentCurrency, startDate, endDate],
        queryFn: async () => {
            const result: any = await analyticsService.getDashboard(
                buildAnalyticsParams(period, refreshTimestamp, currentCurrency, startDate, endDate, {
                    requireCurrency: true,
                }),
            );
            return {
                totalRevenue: Number(result?.totalRevenue) || 0,
                totalCollected: Number(result?.totalCollected) || 0,
                totalOutstanding: Number(result?.totalOutstanding) || 0,
                totalOrders: Number(result?.totalOrders) || 0,
                totalCustomers: Number(result?.totalCustomers) || 0,
                activeCustomers: Number(result?.activeCustomers) || 0,
                currency: result?.currency || currentCurrency,
            };
        },
        enabled,
    });
}
