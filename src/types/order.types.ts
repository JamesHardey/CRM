import type { CustomerItem } from "./customer.types";
import type { OrderPaymentItem } from "./payment.types";

export type OrderStatusValue =
  | "pending"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "delivered";

export const isOrderStatus = (value: string): value is OrderStatusValue =>
  value === "pending" ||
  value === "in_progress" ||
  value === "completed" ||
  value === "cancelled" ||
  value === "delivered";

export type OrderSourceValue =
  | "walk_in"
  | "online"
  | "phone"
  | "instagram"
  | "facebook"
  | "referral"
  | "website"
  | "whatsapp"
  | "tiktok"
  | "pinterest"
  | "other";

export interface OrderLineItem {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface OrderMaterialLineItem {
  id: string;
  orderId: string;
  materialId: string;
  materialName: string;
  unit: string;
  quantityUsed: number;
}

export interface OrderItem {
  id: string;
  orderNumber: string;
  customerId: string;
  customer: CustomerItem | null;
  items: OrderLineItem[];
  materials: OrderMaterialLineItem[];
  payments: OrderPaymentItem[];
  status: OrderStatusValue;
  statusLabel: string;
  paymentStatus: import("./payment.types").PaymentStatusValue;
  paymentStatusLabel: string;
  orderSource: OrderSourceValue;
  orderSourceLabel: string;
  orderSourceCustom?: string;
  currency: string;
  totalAmount: number;
  subtotal: number;
  shippingCost: number;
  vatOrTax: number;
  taxRate: number;
  amountPaid: number;
  balanceDue: number;
  notes: string;
  orderDate: string;
  deliveryDate: string;
  createdAt?: string;
  updatedAt?: string;
}
