import { useQuery, useMutation, useQueryClient, UseQueryOptions } from "@tanstack/react-query";
import productService from "../services/product.service";
import { normalizeProduct } from "../utils/domain-normalizers";
import { ProductItem } from "../types/domain.types";

const invalidateProducts = async (queryClient: ReturnType<typeof useQueryClient>) => {
    await queryClient.invalidateQueries({ queryKey: ["products"] });
};

export function useProducts(
    params?: Record<string, string>,
    enabled = true,
    options?: Omit<UseQueryOptions<any>, "queryKey" | "queryFn" | "enabled">
) {
    return useQuery({
        queryKey: ["products", params?.businessId || "current", params],
        queryFn: async () => {
            const response: any = await productService.getAll(params);

            const data = response?.data || response;
            if (Array.isArray(data)) {
                const products = data
                    .map((item) => normalizeProduct(item))
                    .filter((item): item is ProductItem => item !== null);

                return {
                    products,
                    pagination: { total: products.length, globalTotal: products.length }
                };
            }

            const rawProducts = Array.isArray(data?.products)
                ? data.products
                : Array.isArray(data?.rows)
                  ? data.rows
                  : [];

            const products = rawProducts
                .map((item: unknown) => normalizeProduct(item))
                .filter((item: ProductItem | null): item is ProductItem => item !== null);

            return {
                ...data,
                products,
                pagination: data?.pagination || {
                    total: products.length,
                    globalTotal: products.length,
                },
            };
        },
        enabled: enabled,
        staleTime: 1000 * 60,
        ...options as any,
    });
}

export function useProduct(id: string, enabled = true) {
    return useQuery({
        queryKey: ["product", id],
        queryFn: async () => {
            const response: any = await productService.getOne(id);
            return normalizeProduct(response?.data?.product || response?.product || response);
        },
        enabled: enabled && !!id,
    });
}

export function useCreateProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: any) => productService.create(data),
        onSuccess: async () => {
            await invalidateProducts(queryClient);
        },
    });
}

export function useUpdateProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: any }) =>
            productService.update(id, data),
        onSuccess: async () => {
            await invalidateProducts(queryClient);
        },
    });
}

export function useDeleteProduct() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => productService.deleteProduct(id),
        onSuccess: async () => {
            await invalidateProducts(queryClient);
        },
    });
}

export function useDeleteProductImage() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, imageId }: { id: string; imageId: string }) =>
            productService.deleteProductImage(id, imageId),
        onSuccess: async (_, variables) => {
            await invalidateProducts(queryClient);
            await queryClient.invalidateQueries({ queryKey: ["product", variables.id] });
        },
    });
}
