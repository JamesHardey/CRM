import { create } from "zustand";
import { normalizePaymentStatus } from "../utils/invoice";

export interface InvoiceItem {
  id: string;
  productId?: string;
  name: string;
  desc: string;
  qty: number;
  amount: number;
  currency?: string;
  selectionKey?: string;
  fabricName?: string;
  fabricPrice?: number;
}

interface InvoiceStore {
  customer: unknown | null;
  customerId: string | null;
  order: unknown | null;
  orderId: string | null;
  items: InvoiceItem[];
  subtotal: number;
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
  setCustomer: (customer: unknown) => void;
  setOrder: (order: unknown) => void;
  addItem: (item: Omit<InvoiceItem, "id">) => void;
  setItems: (items: InvoiceItem[]) => void;
  setShipping: (shipping: number) => void;
  setVAT: (vat: number) => void;
  setDiscount: (discount: number) => void;
  setAdvancePayment: (amount: number) => void;
  removeItem: (id: string) => void;
  setPaymentStatus: (status: string) => void;
  setNotes: (notes: string) => void;
  setInvoiceDate: (date: string) => void;
  setDueDate: (date: string) => void;
  setDeliveryDate: (date: string) => void;
  setPaymentDate: (date: string) => void;
  setCurrency: (currency: string) => void;
  setOrderSource: (source: string) => void;
  setMeasurements: (measurements: Record<string, string>) => void;
  setMeasurementUnit: (unit: "inch" | "cm") => void;
  reset: () => void;
}

const toRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const toNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toIsoDate = (value?: Date) => (value || new Date()).toISOString();

const addDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
};

const calculateTotals = (
  items: InvoiceItem[],
  shipping: number,
  vatPercentage: number,
  discount: number,
) => {
  const subtotal = items.reduce((sum, item) => sum + item.amount * item.qty, 0);
  const taxAmount = ((subtotal + shipping) * vatPercentage) / 100;
  const total = Math.max(subtotal + shipping + taxAmount - discount, 0);
  return { subtotal, taxAmount, total };
};

const getCustomerId = (customer: unknown) => {
  const record = toRecord(customer);
  return typeof record.id === "string" ? record.id : null;
};

const initialInvoiceDate = toIsoDate();
const initialDueDate = addDays(30);

export const useInvoiceStore = create<InvoiceStore>((set) => ({
  customer: null,
  customerId: null,
  order: null,
  orderId: null,
  items: [],
  subtotal: 0,
  vat: 0,
  taxAmount: 0,
  shipping: 0,
  discount: 0,
  total: 0,
  advancePayment: 0,
  paymentStatus: "no_payment",
  notes: "",
  invoiceDate: initialInvoiceDate,
  dueDate: initialDueDate,
  deliveryDate: initialDueDate,
  paymentDate: initialInvoiceDate,
  currency: "",
  orderSource: "walk_in",
  measurements: {},
  measurementUnit: "inch",

  setCustomer: (customer) =>
    set({
      customer,
      customerId: getCustomerId(customer),
    }),
  setOrder: (order) => {
    const record = toRecord(order);
    const customer = record.customer ?? null;
    const totalAmount = toNumber(record.totalAmount);
    const paidAmount = toNumber(record.amountPaid ?? record.advancePayment);
    const deliveryDate =
      typeof record.deliveryDate === "string" ? record.deliveryDate : undefined;
    const currency = typeof record.currency === "string" ? record.currency : "NGN";
    const orderSource =
      typeof record.orderSource === "string" ? record.orderSource : "walk_in";

    set({
      order,
      orderId: typeof record.id === "string" ? record.id : null,
      customer,
      customerId: getCustomerId(customer),
      advancePayment: paidAmount,
      paymentStatus: normalizePaymentStatus(
        record.paymentStatus,
        paidAmount,
        totalAmount,
      ),
      deliveryDate: deliveryDate || initialDueDate,
      dueDate: deliveryDate || initialDueDate,
      currency,
      orderSource,
    });
  },
  addItem: (item) =>
    set((state) => {
      const existingItem = item.productId
        ? state.items.find(
            (currentItem) =>
              currentItem.productId === item.productId &&
              currentItem.currency === item.currency &&
              currentItem.selectionKey === item.selectionKey,
          )
        : null;

      const newItems = existingItem
        ? state.items.map((currentItem) =>
            currentItem.id === existingItem.id
              ? {
                  ...currentItem,
                  qty: currentItem.qty + item.qty,
                }
              : currentItem,
          )
        : [
            ...state.items,
            { ...item, id: Math.random().toString(36).substring(7) },
          ];

      const totals = calculateTotals(
        newItems,
        state.shipping,
        state.vat,
        state.discount,
      );
      return { items: newItems, ...totals };
    }),
  setItems: (items) =>
    set((state) => {
      const totals = calculateTotals(
        items,
        state.shipping,
        state.vat,
        state.discount,
      );
      return { items, ...totals };
    }),
  removeItem: (id) =>
    set((state) => {
      const newItems = state.items.filter((item) => item.id !== id);
      const totals = calculateTotals(
        newItems,
        state.shipping,
        state.vat,
        state.discount,
      );
      return { items: newItems, ...totals };
    }),
  setShipping: (shipping) =>
    set((state) => {
      const totals = calculateTotals(
        state.items,
        shipping,
        state.vat,
        state.discount,
      );
      return { shipping, ...totals };
    }),
  setVAT: (vat) =>
    set((state) => {
      const totals = calculateTotals(
        state.items,
        state.shipping,
        vat,
        state.discount,
      );
      return { vat, ...totals };
    }),
  setDiscount: (discount) =>
    set((state) => {
      const totals = calculateTotals(
        state.items,
        state.shipping,
        state.vat,
        discount,
      );
      return { discount, ...totals };
    }),
  setAdvancePayment: (amount) =>
    set((state) => ({
      advancePayment: amount,
      paymentStatus: normalizePaymentStatus(state.paymentStatus, amount, state.total),
    })),
  setPaymentStatus: (status) =>
    set((state) => ({
      paymentStatus: normalizePaymentStatus(status, state.advancePayment, state.total),
    })),
  setNotes: (notes) => set({ notes }),
  setInvoiceDate: (date) => set({ invoiceDate: date }),
  setDueDate: (date) => set({ dueDate: date }),
  setDeliveryDate: (date) => set({ deliveryDate: date }),
  setPaymentDate: (date) => set({ paymentDate: date }),
  setCurrency: (currency) => set({ currency }),
  setOrderSource: (source) => set({ orderSource: source }),
  setMeasurements: (measurements) => set({ measurements }),
  setMeasurementUnit: (measurementUnit) => set({ measurementUnit }),
  reset: () => {
    const invoiceDate = toIsoDate();
    const dueDate = addDays(30);

    set({
      customer: null,
      customerId: null,
      order: null,
      orderId: null,
      items: [],
      subtotal: 0,
      vat: 0,
      taxAmount: 0,
      shipping: 0,
      discount: 0,
      total: 0,
      advancePayment: 0,
      paymentStatus: "no_payment",
      notes: "",
      invoiceDate,
      dueDate,
      deliveryDate: dueDate,
      paymentDate: invoiceDate,
      currency: "",
      orderSource: "walk_in",
      measurements: {},
      measurementUnit: "inch",
    });
  },
}));
