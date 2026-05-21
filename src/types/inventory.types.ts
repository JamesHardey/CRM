export type UnitType = "Meters" | "Yards" | "Pieces" | "Units" | string;

export interface MaterialCategory {
  id: string;
  name: string;
}

export interface MaterialItem {
  id: string;
  name: string;
  categoryId: string;
  category?: string;
  categoryName?: string;
  fabricType?: string;
  unit: UnitType;
  quantity: number;
  stock: number;
  reorderLevel: number;
  lowStock?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MovementType = "IN" | "OUT" | "initial" | "in" | "out" | "order_use" | "order_release" | "adjustment";

export interface StockMovement {
  id: string;
  materialId: string;
  type: MovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  reason?: string;
  vendor?: string;
  date: string;
  createdAt: string;
}

export interface InventoryStats {
  totalMaterials: number;
  lowStockItems: number;
}

export interface InventoryAlert {
  id: string;
  materialId: string;
  materialName?: string;
  type: "low_stock" | string;
  status: "active" | "resolved" | string;
  seenAt?: string | null;
  metadata?: {
    quantity?: number;
    reorderLevel?: number;
    unit?: string;
    materialName?: string;
  } | null;
  createdAt: string;
}
