import { CustomerItem } from "../types/customer.types";
import { asNumber, asRecord, asString } from "./normalizer-helpers";

export const normalizeCustomerStatus = (
  value: unknown,
): CustomerItem["status"] => {
  const status = asString(value).toLowerCase();

  if (status === "active" || status === "vip") {
    return status;
  }

  return "new";
};

export const getCustomerStatusLabel = (
  status: CustomerItem["status"],
): CustomerItem["statusLabel"] => {
  if (status === "active") {
    return "Active";
  }

  if (status === "vip") {
    return "VIP";
  }

  return "New";
};

export const normalizeCustomer = (input: unknown): CustomerItem | null => {
  const raw = asRecord(input);
  const status = normalizeCustomerStatus(raw.status);
  const orders = Array.isArray(raw.orders) ? raw.orders : [];
  const measurements = Array.isArray(raw.measurements) ? raw.measurements : [];

  if (!asString(raw.id) && !asString(raw.name)) {
    return null;
  }

  const rawTotals = asRecord(raw.totalSpentByCurrency);
  const totalSpentByCurrency = Object.entries(rawTotals).reduce<
    Record<string, number>
  >((acc, [currency, amount]) => {
    if (!currency) {
      return acc;
    }

    acc[currency.toUpperCase()] = asNumber(amount);
    return acc;
  }, {});

  return {
    id: asString(raw.id),
    name: asString(raw.name),
    email: asString(raw.email),
    phone: asString(raw.phone),
    address: asString(raw.address),
    gender: asString(raw.gender),
    status,
    statusLabel: getCustomerStatusLabel(status),
    orderCount:
      typeof raw.orderCount === "number"
        ? raw.orderCount
        : orders.length || asNumber(asRecord(raw._count).orders),
    totalSpent: asNumber(raw.totalSpent),
    totalSpentByCurrency,
    orders,
    measurements,
    createdAt: asString(raw.createdAt) || undefined,
    updatedAt: asString(raw.updatedAt) || undefined,
  };
};
