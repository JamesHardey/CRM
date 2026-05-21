import {
  OrderItem,
  OrderLineItem,
  OrderMaterialLineItem,
  OrderSourceValue,
  OrderStatusValue,
  isOrderStatus,
} from "../types/order.types";
import { OrderPaymentItem } from "../types/payment.types";
import { normalizeCustomer } from "./customer-normalizers";
import {
  getPaymentStatusLabel,
  normalizePayment,
  normalizePaymentStatus,
} from "./payment-normalizers";
import { asNumber, asRecord, asString, toTitleCaseLabel } from "./normalizer-helpers";



const isOrderSource = (value: string): value is OrderSourceValue =>
  value === "walk_in" ||
  value === "online" ||
  value === "phone" ||
  value === "instagram" ||
  value === "facebook" ||
  value === "referral" ||
  value === "website" ||
  value === "whatsapp" ||
  value === "tiktok" ||
  value === "pinterest" ||
  value === "other";

export const normalizeOrderStatus = (value: unknown): OrderStatusValue => {
  const status = asString(value).toLowerCase();
  return isOrderStatus(status) ? status : "pending";
};

export const getOrderStatusLabel = (status: OrderStatusValue) =>
  toTitleCaseLabel(status);

export const normalizeOrderSource = (value: unknown): OrderSourceValue => {
  const source = asString(value).toLowerCase();
  return isOrderSource(source) ? source : "walk_in";
};

export const getOrderSourceLabel = (source: OrderSourceValue) =>
  source === "walk_in" ? "Walk-in" : toTitleCaseLabel(source);

const normalizeOrderItem = (input: unknown): OrderLineItem | null => {
  const raw = asRecord(input);
  const productId = asString(raw.productId) || asString(raw.id);
  const quantity = asNumber(raw.quantity) || 1;
  const unitPrice = asNumber(raw.unitPrice ?? raw.price);
  const totalPrice =
    asNumber(raw.totalPrice) || Number((unitPrice * quantity).toFixed(2));

  if (!productId && !asString(raw.productName) && !asString(raw.name)) {
    return null;
  }

  return {
    id: asString(raw.id) || productId,
    orderId: asString(raw.orderId),
    productId,
    productName: asString(raw.productName) || asString(raw.name) || "Item",
    description: asString(raw.description),
    quantity,
    unitPrice,
    totalPrice,
  };
};

const normalizeOrderMaterial = (input: unknown): OrderMaterialLineItem | null => {
  const raw = asRecord(input);
  const materialId = asString(raw.materialId) || asString(raw.id);

  if (!materialId && !asString(raw.materialName) && !asString(raw.name)) {
    return null;
  }

  return {
    id: asString(raw.id) || materialId,
    orderId: asString(raw.orderId),
    materialId,
    materialName:
      toTitleCaseLabel(
        (asString(raw.materialName) || asString(raw.name) || "Material").replace(
          /\s+/g,
          "_",
        ),
      ) || "Material",
    unit: asString(raw.unit) || "units",
    quantityUsed: asNumber(raw.quantityUsed ?? raw.quantity) || 0,
  };
};

export const normalizeOrder = (input: unknown): OrderItem | null => {
  const raw = asRecord(input);
  const items = (Array.isArray(raw.items) ? raw.items : [])
    .map((item) => normalizeOrderItem(item))
    .filter((item): item is OrderLineItem => item !== null);
  const payments = (Array.isArray(raw.payments) ? raw.payments : [])
    .map((item) => normalizePayment(item))
    .filter((item): item is OrderPaymentItem => item !== null);
  const materials = (Array.isArray(raw.materials) ? raw.materials : [])
    .map((item) => normalizeOrderMaterial(item))
    .filter((item): item is OrderMaterialLineItem => item !== null);
  const subtotal =
    asNumber(raw.subtotal) ||
    Number(items.reduce((sum, item) => sum + item.totalPrice, 0).toFixed(2));
  const totalAmount = asNumber(raw.totalAmount ?? raw.total);
  const shippingCost = asNumber(raw.shippingCost ?? raw.shipping);
  const vatOrTax = asNumber(raw.vatOrTax ?? raw.vat);
  const amountPaid =
    asNumber(raw.amountPaid) ||
    Number(payments.reduce((sum, payment) => sum + payment.amount, 0).toFixed(2));
  const status = normalizeOrderStatus(raw.status);
  const paymentStatus = normalizePaymentStatus(raw.paymentStatus);
  const orderSource = normalizeOrderSource(raw.orderSource ?? raw.pos);

  if (!asString(raw.id) && !asString(raw.orderNumber)) {
    return null;
  }

  return {
    id: asString(raw.id),
    orderNumber: asString(raw.orderNumber) || asString(raw.id),
    customerId: asString(raw.customerId),
    customer: normalizeCustomer(raw.customer),
    items,
    materials,
    payments,
    status,
    statusLabel: getOrderStatusLabel(status),
    paymentStatus,
    paymentStatusLabel: getPaymentStatusLabel(paymentStatus),
    orderSource,
    orderSourceLabel: getOrderSourceLabel(orderSource),
    orderSourceCustom: asString(raw.orderSourceCustom) || undefined,
    currency: asString(raw.currency).toUpperCase() || "NGN",
    totalAmount,
    subtotal,
    shippingCost,
    vatOrTax,
    taxRate: asNumber(raw.taxRate),
    amountPaid,
    balanceDue: Number(Math.max(totalAmount - amountPaid, 0).toFixed(2)),
    notes: asString(raw.notes),
    orderDate:
      asString(raw.orderDate) ||
      asString(raw.createdAt) ||
      new Date().toISOString(),
    deliveryDate: asString(raw.deliveryDate),
    createdAt: asString(raw.createdAt) || undefined,
    updatedAt: asString(raw.updatedAt) || undefined,
  };
};
