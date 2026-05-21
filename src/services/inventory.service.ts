import apiClient from '../api/client';
import { MaterialItem, InventoryAlert } from '../types/inventory.types';
import { toTitleCaseLabel } from '../utils/normalizer-helpers';

const unwrap = (response: any) => response?.data?.data || response?.data || response;

const toDisplayMaterialName = (value: unknown) => {
  const raw = typeof value === "string" ? value.trim() : "";
  return raw ? toTitleCaseLabel(raw.replace(/\s+/g, "_")) : "";
};

const toDisplayCategoryName = (value: unknown) => {
  const raw = typeof value === "string" ? value.trim() : "";
  return raw ? raw.toUpperCase() : "";
};

export const normalizeMaterial = (input: any): MaterialItem | null => {
  if (!input) return null;

  const quantity = Number(input.quantity ?? input.stock ?? 0);
  const categoryId = input.categoryId ?? input.category ?? "";
  const categoryName =
    input.categoryName || input.category?.name || input.category || "";

  return {
    ...input,
    id: input.id,
    name: toDisplayMaterialName(input.name || ""),
    categoryId,
    category: categoryId,
    categoryName: toDisplayCategoryName(categoryName),
    fabricType: input.fabricType
      ? toDisplayMaterialName(input.fabricType)
      : undefined,
    unit: input.unit || "units",
    quantity,
    stock: quantity,
    reorderLevel: Number(input.reorderLevel ?? 0),
    lowStock: Boolean(input.lowStock ?? quantity <= Number(input.reorderLevel ?? 0)),
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
  };
};

const normalizeMovementType = (type: string) => {
  const value = String(type || "").toLowerCase();
  if (value === "in" || value === "initial" || value === "order_release") return "IN";
  if (value === "out" || value === "order_use" || value === "adjustment") return "OUT";
  return type;
};

export const normalizeStockMovement = (input: any) => ({
  ...input,
  type: normalizeMovementType(input?.type),
  quantity: Number(input?.quantity || 0),
  previousStock: Number(input?.previousStock || 0),
  newStock: Number(input?.newStock || 0),
  vendor: input?.vendor ? toDisplayMaterialName(input.vendor) : null,
  date: input?.date || input?.createdAt,
});

const inventoryService = {
  async getMaterials(params?: Record<string, string>) {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    const response = await apiClient.get(`/inventory/materials${query}`);
    return unwrap(response);
  },

  async getMaterial(id: string) {
    const response = await apiClient.get(`/inventory/materials/${id}`);
    const data = unwrap(response);
    return normalizeMaterial(data?.material || data);
  },

  async createMaterial(data: {
    name: string;
    categoryId: string;
    fabricType?: string | null;
    unit: string;
    stock: number;
    reorderLevel: number;
  }) {
    const response = await apiClient.post('/inventory/materials', data);
    return unwrap(response);
  },

  async updateMaterial(id: string, data: {
    name?: string;
    categoryId?: string;
    fabricType?: string | null;
    unit?: string;
    reorderLevel?: number;
  }) {
    const response = await apiClient.put(`/inventory/materials/${id}`, data);
    return unwrap(response);
  },

  async deleteMaterial(id: string) {
    const response = await apiClient.delete(`/inventory/materials/${id}`);
    return unwrap(response);
  },

  async getCategories() {
    const response = await apiClient.get('/inventory/categories');
    const data = unwrap(response);
    return data?.categories || data || [];
  },

  async createCategory(name: string) {
    const response = await apiClient.post('/inventory/categories', { name });
    const data = unwrap(response);
    return data?.category || data;
  },

  async getStockMovements(materialId: string, params?: Record<string, string>) {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    const response = await apiClient.get(`/inventory/materials/${materialId}/movements${query}`);
    const data = unwrap(response);
    return {
      movements: (data?.movements || data?.rows || (Array.isArray(data) ? data : [])).map(normalizeStockMovement),
      pagination: data?.pagination,
    };
  },

  async adjustStock(materialId: string, data: {
    type: "IN" | "OUT";
    quantity: number;
    date: string;
    reason?: string;
    vendor?: string;
  }) {
    const response = await apiClient.post(`/inventory/materials/${materialId}/adjust`, data);
    return unwrap(response);
  },

  async getStats() {
    const response = await apiClient.get('/inventory/stats');
    const data = unwrap(response);
    return data?.stats || data;
  },

  async getAlerts(params?: Record<string, string>) {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    const response = await apiClient.get(`/inventory/alerts${query}`);
    const data = unwrap(response);
    return {
      alerts: (data?.alerts || (Array.isArray(data) ? data : [])).map((alert: InventoryAlert) => ({
        ...alert,
        materialName: toDisplayMaterialName(
          alert.materialName || alert.metadata?.materialName || "",
        ),
        metadata: alert.metadata
          ? {
              ...alert.metadata,
              materialName: toDisplayMaterialName(alert.metadata.materialName || ""),
            }
          : alert.metadata,
      })) as InventoryAlert[],
      pagination: data?.pagination,
    };
  },

  async markAllAlertsSeen() {
    const response = await apiClient.post('/inventory/alerts/seen');
    return unwrap(response);
  },

  async markAlertSeen(alertId: string) {
    const response = await apiClient.post(`/inventory/alerts/${alertId}/seen`);
    return unwrap(response);
  }
};

export default inventoryService;
