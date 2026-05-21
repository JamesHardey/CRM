import { formatCurrencyAmount } from "./currency";

export type InvoiceStatus =
  | "pending"
  | "partially_paid"
  | "fully_paid"
  | "overdue";

export type PaymentStatus = "no_payment" | "partially_paid" | "fully_paid";

export type InvoiceLineItem = {
  id: string;
  name: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
};

export type NormalizedInvoice = {
  id: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  statusLabel: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  invoiceDate?: string;
  dueDate?: string;
  currency: string;
  subtotal: number;
  shipping: number;
  tax: number;
  taxRate: number;
  discount: number;
  total: number;
  paid: number;
  outstanding: number;
  notes: string;
  items: InvoiceLineItem[];
  orderId?: string;
};

export type InvoiceDraftSnapshot = {
  customer: unknown;
  customerId: string | null;
  order: unknown;
  orderId: string | null;
  items: Array<{
    productId?: string;
    name: string;
    desc: string;
    qty: number;
    amount: number;
    currency?: string;
    selectionKey?: string;
    fabricName?: string;
    fabricPrice?: number;
  }>;
  vat: number;
  taxAmount: number;
  shipping: number;
  discount: number;
  total: number;
  advancePayment: number;
  paymentStatus: string;
  notes: string;
  invoiceDate: string;
  dueDate: string;
  deliveryDate: string;
  paymentDate: string;
  currency: string;
  orderSource: string;
  measurements: Record<string, string>;
  measurementUnit: "inch" | "cm";
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export const toNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const asString = (value: unknown, fallback = "") =>
  typeof value === "string" && value.length > 0 ? value : fallback;

export const normalizeInvoiceStatus = (value: unknown): InvoiceStatus => {
  const normalized = asString(value, "pending").toLowerCase().replace(/\s+/g, "_");

  if (normalized === "paid" || normalized === "fully_paid") {
    return "fully_paid";
  }

  if (normalized === "partial" || normalized === "partially_paid") {
    return "partially_paid";
  }

  if (normalized === "overdue") {
    return "overdue";
  }

  return "pending";
};

export const normalizePaymentStatus = (
  value: unknown,
  paidAmount = 0,
  totalAmount = 0,
): PaymentStatus => {
  const normalized = asString(value).toLowerCase().replace(/\s+/g, "_");

  if (normalized === "paid" || normalized === "fully_paid") {
    return "fully_paid";
  }

  if (normalized === "partial" || normalized === "partially_paid") {
    return "partially_paid";
  }

  if (paidAmount > 0 && totalAmount > 0) {
    return paidAmount >= totalAmount ? "fully_paid" : "partially_paid";
  }

  return "no_payment";
};

export const getInvoiceStatusLabel = (status: unknown) => {
  switch (normalizeInvoiceStatus(status)) {
    case "fully_paid":
      return "Fully Paid";
    case "partially_paid":
      return "Partially Paid";
    case "overdue":
      return "Overdue";
    default:
      return "Pending";
  }
};

export const getInvoiceStatusStyle = (status: unknown) => {
  switch (normalizeInvoiceStatus(status)) {
    case "fully_paid":
      return { bg: "#F0FDF4", text: "#16A34A" };
    case "partially_paid":
      return { bg: "#EFF6FF", text: "#2563EB" };
    case "overdue":
      return { bg: "#FEF2F2", text: "#DC2626" };
    default:
      return { bg: "#FFF7ED", text: "#EA580C" };
  }
};

export const getInvoiceFilterParams = (filter: string) => {
  switch (filter) {
    case "Pending":
      return { status: "pending" };
    case "Partially Paid":
      return { status: "partially_paid" };
    case "Fully Paid":
      return { status: "fully_paid" };
    case "Overdue":
      return { status: "overdue" };
    default:
      return {};
  }
};

const normalizeLineItem = (item: unknown, index: number): InvoiceLineItem => {
  const record = asRecord(item);
  const product = asRecord(record.product);
  const quantity = toNumber(record.quantity ?? record.qty, 1);
  const unitPrice = toNumber(record.unitPrice ?? record.price ?? record.amount);
  const total = toNumber(record.totalPrice ?? record.total, quantity * unitPrice);

  return {
    id: asString(record.id, String(index)),
    name: asString(record.productName ?? record.name ?? product.name, "Product"),
    description: asString(record.description ?? product.description),
    quantity,
    unitPrice,
    total,
  };
};

export const normalizeInvoice = (value: unknown): NormalizedInvoice => {
  const invoice = asRecord(value);
  const order = asRecord(invoice.order);
  const customer = asRecord(invoice.customer ?? order.customer);
  const itemsSource = asArray(order.items).length > 0 ? order.items : invoice.items;
  const items = asArray(itemsSource).map(normalizeLineItem);
  const subtotal =
    toNumber(invoice.subtotal) ||
    items.reduce((sum, item) => sum + item.total, 0);
  const shipping = toNumber(order.shippingCost ?? invoice.shippingCost ?? invoice.shipping);
  const tax = toNumber(invoice.tax ?? order.vatOrTax ?? invoice.vat);
  const discount = toNumber(invoice.discount);
  const total = toNumber(invoice.total ?? order.totalAmount, subtotal + shipping + tax - discount);
  const paid = toNumber(order.advancePayment ?? invoice.advancePayment);
  const outstanding = toNumber(
    order.remainingPayment ?? invoice.outstanding,
    Math.max(total - paid, 0),
  );
  const status = normalizeInvoiceStatus(
    invoice.status ?? order.paymentStatus ?? order.status,
  );

  return {
    id: asString(invoice.id),
    invoiceNumber: asString(invoice.invoiceNumber, asString(invoice.id, "Invoice")),
    status,
    statusLabel: getInvoiceStatusLabel(status),
    customerName: asString(customer.name ?? invoice.customerName, "Unknown Customer"),
    customerPhone: asString(customer.phone),
    customerEmail: asString(customer.email),
    invoiceDate: asString(invoice.invoiceDate ?? invoice.createdAt),
    dueDate: asString(invoice.dueDate),
    currency: asString(invoice.currency ?? order.currency, "NGN"),
    subtotal,
    shipping,
    tax,
    taxRate: toNumber(invoice.taxRate ?? order.taxRate),
    discount,
    total,
    paid,
    outstanding,
    notes: asString(invoice.notes ?? order.notes),
    items,
    orderId: asString(invoice.orderId ?? order.id) || undefined,
  };
};

export const formatInvoiceMoney = (amount: number, currency?: string | null) =>
  formatCurrencyAmount(amount, currency);

export const buildInvoiceCreatePayload = (draft: InvoiceDraftSnapshot) => {
  const customer = asRecord(draft.customer);
  const paymentStatus = normalizePaymentStatus(
    draft.paymentStatus,
    draft.advancePayment,
    draft.total,
  );
  const commonPayload = {
    invoiceDate: draft.invoiceDate,
    expiryDate: draft.dueDate,
    deliveryDate: draft.deliveryDate,
    paymentDate: draft.paymentDate,
    advancePayment: draft.advancePayment,
    paymentStatus,
    notes: draft.notes,
  };

  if (draft.orderId) {
    return {
      ...commonPayload,
      orderId: draft.orderId,
    };
  }

  return {
    ...commonPayload,
    customer: {
      id: draft.customerId || asString(customer.id) || undefined,
      name: asString(customer.name),
      email: asString(customer.email) || undefined,
      phone: asString(customer.phone) || undefined,
      address: asString(customer.address) || undefined,
      gender: asString(customer.gender) || undefined,
    },
    items: draft.items.map((item) => ({
      id: item.productId,
      name: item.name,
      description: item.desc,
      quantity: item.qty,
      unitPrice: item.amount,
      fabricName: item.fabricName,
      fabricPrice: item.fabricPrice,
    })),
    shippingCost: draft.shipping,
    vatOrTax: draft.taxAmount,
    taxRate: draft.vat,
    discount: draft.discount,
    currency: draft.currency || "NGN",
    orderSource: draft.orderSource || "walk_in",
    measurements: draft.measurements,
    unit: draft.measurementUnit,
  };
};
