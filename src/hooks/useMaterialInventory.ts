import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import inventoryService from "../services/inventory.service";
import { MaterialItem } from "../types/inventory.types";
import { normalizeMaterial } from "../services/inventory.service";

type CreateMaterialPayload = {
  name: string;
  categoryId: string;
  fabricType?: string | null;
  unit: string;
  stock: number;
  reorderLevel: number;
};

type UpdateMaterialPayload = {
  name?: string;
  categoryId?: string;
  fabricType?: string | null;
  unit?: string;
  reorderLevel?: number;
};

export function useMaterials(
  params?: Record<string, string>,
  enabled = true,
) {
  return useQuery({
    queryKey: ["materials", params],
    queryFn: async () => {
      const response = await inventoryService.getMaterials(params);
      const data = response?.data || response;
      const rawMaterials = data.materials || (Array.isArray(data) ? data : []);
      const materials = rawMaterials
        .map((item: unknown) => normalizeMaterial(item))
        .filter((item: MaterialItem | null): item is MaterialItem => item !== null);

      return {
        materials,
        pagination: data.pagination || { total: materials.length },
      };
    },
    enabled,
  });
}

const invalidateInventory = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ["materials"] });
  queryClient.invalidateQueries({ queryKey: ["inventory-stats"] });
  queryClient.invalidateQueries({ queryKey: ["inventory-alerts"] });
};

export function useMaterial(id: string, enabled = true) {
  return useQuery({
    queryKey: ["material", id],
    queryFn: () => inventoryService.getMaterial(id),
    enabled: enabled && !!id,
  });
}

export function useMaterialCategories(enabled = true) {
  return useQuery({
    queryKey: ["material-categories"],
    queryFn: async () => {
        const response = await inventoryService.getCategories();
        return response?.data || response || [];
    },
    enabled,
  });
}

export function useCreateMaterial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMaterialPayload) => inventoryService.createMaterial(data),
    onSuccess: () => {
      invalidateInventory(queryClient);
    },
  });
}

export function useUpdateMaterial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateMaterialPayload }) =>
      inventoryService.updateMaterial(id, data),
    onSuccess: (_, variables) => {
      invalidateInventory(queryClient);
      queryClient.invalidateQueries({ queryKey: ["material", variables.id] });
    },
  });
}

export function useDeleteMaterial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => inventoryService.deleteMaterial(id),
    onSuccess: (_, id) => {
      invalidateInventory(queryClient);
      queryClient.invalidateQueries({ queryKey: ["material", id] });
      queryClient.invalidateQueries({ queryKey: ["stock-movements", id] });
    },
  });
}

export function useAdjustStock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ materialId, data }: { materialId: string; data: any }) =>
      inventoryService.adjustStock(materialId, data),
    onSuccess: (_, variables) => {
      invalidateInventory(queryClient);
      queryClient.invalidateQueries({ queryKey: ["material", variables.materialId] });
      queryClient.invalidateQueries({ queryKey: ["stock-movements", variables.materialId] });
    },
  });
}

export function useStockMovements(
  materialId: string,
  params?: Record<string, string>,
  enabled = true,
) {
  return useQuery({
    queryKey: ["stock-movements", materialId, params],
    queryFn: async () => {
      const response = await inventoryService.getStockMovements(materialId, params);
      return {
        movements: response?.movements || [],
        pagination: response?.pagination,
      };
    },
    enabled: enabled && !!materialId,
  });
}

export function useInventoryStats(enabled = true) {
  return useQuery({
    queryKey: ["inventory-stats"],
    queryFn: () => inventoryService.getStats(),
    enabled,
  });
}

export function useInventoryAlerts(
  params?: Record<string, string>,
  enabled = true,
) {
  return useQuery({
    queryKey: ["inventory-alerts", params],
    queryFn: () => inventoryService.getAlerts(params),
    enabled,
  });
}

export function useMarkAllInventoryAlertsSeen() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => inventoryService.markAllAlertsSeen(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory-alerts"] });
    },
  });
}

export function useMarkInventoryAlertSeen() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (alertId: string) => inventoryService.markAlertSeen(alertId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory-alerts"] });
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => inventoryService.createCategory(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["material-categories"] });
    },
  });
}
