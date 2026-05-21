export interface CustomerItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  gender: string;
  status: "new" | "active" | "vip";
  statusLabel: "New" | "Active" | "VIP";
  orderCount: number;
  totalSpent: number;
  totalSpentByCurrency: Record<string, number>;
  orders: unknown[];
  measurements: unknown[];
  createdAt?: string;
  updatedAt?: string;
}
