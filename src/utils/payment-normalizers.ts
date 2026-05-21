import {
  OrderPaymentItem,
  PaymentStatusValue,
} from "../types/payment.types";
import { asNumber, asRecord, asString, toTitleCaseLabel } from "./normalizer-helpers";

const isPaymentStatus = (value: string): value is PaymentStatusValue =>
  value === "no_payment" ||
  value === "partially_paid" ||
  value === "fully_paid";

export const normalizePaymentStatus = (
  value: unknown,
): PaymentStatusValue => {
  const status = asString(value).toLowerCase();
  return isPaymentStatus(status) ? status : "no_payment";
};

export const getPaymentStatusLabel = (status: PaymentStatusValue) => {
  if (status === "no_payment") {
    return "No Payment";
  }

  return toTitleCaseLabel(status);
};

export const normalizePayment = (input: unknown): OrderPaymentItem | null => {
  const raw = asRecord(input);
  const status = normalizePaymentStatus(raw.status);

  if (!asString(raw.id) && !asString(raw.orderId)) {
    return null;
  }

  return {
    id: asString(raw.id),
    orderId: asString(raw.orderId),
    amount: asNumber(raw.amount),
    status,
    statusLabel: getPaymentStatusLabel(status),
    paymentDate:
      asString(raw.paymentDate) ||
      asString(raw.createdAt) ||
      new Date().toISOString(),
    createdAt: asString(raw.createdAt) || undefined,
    updatedAt: asString(raw.updatedAt) || undefined,
  };
};
