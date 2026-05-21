import type { Router } from "expo-router";
import type { CustomerItem } from "../types/customer.types";

export const ORDER_FLOW_ROUTES = {
  entry: "/orders/new-order",
  products: "/orders/new-order/products-pricing",
  materials: "/orders/new-order/materials",
  productLookup: "/orders/new-order/select-products",
  measurement: "/orders/new-order/measurement",
  timeline: "/orders/new-order/timeline-payment",
  review: "/orders/new-order/review",
  exit: "/(tabs)/orders",
} as const;

export const INVOICE_FLOW_ROUTES = {
  entry: "/invoices/new",
  products: "/invoices/add-products",
  productLookup: "/invoices/select-products",
  customer: "/invoices/customer-details",
  customerLookup: "/invoices/select-customer",
  payment: "/invoices/payment-details",
  review: "/invoices/review",
  exit: "/invoices",
} as const;

export const getStringParam = (
  value: string | string[] | undefined,
): string | undefined => {
  if (Array.isArray(value)) {
    return value[0];
  }

  return typeof value === "string" && value.length > 0 ? value : undefined;
};

export const getCustomerRouteParams = (customer?: CustomerItem | null) => {
  if (!customer) {
    return {};
  }

  return {
    customerId: customer.id,
    customerName: customer.name,
    customerEmail: customer.email,
    customerPhone: customer.phone,
    customerAddress: customer.address,
    customerGender: customer.gender,
    customerStatus: customer.statusLabel,
  };
};

export const replaceWithFallback = (
  router: Router,
  target: string | undefined,
  fallback: string,
) => {
  router.replace(target || fallback);
};

export const dismissToWithFallback = (
  router: Router,
  target: string | undefined,
  fallback: string,
) => {
  router.dismissTo(target || fallback);
};

export const goBackWithFallback = (router: Router, fallback: string) => {
  if (router.canGoBack()) {
    router.back();
    return;
  }

  router.replace(fallback);
};

export const getDefaultBackFallback = (pathname: string) => {
  const normalizedPath = pathname.startsWith("/(tabs)")
    ? pathname.replace("/(tabs)", "")
    : pathname;

  if (normalizedPath.startsWith("/orders")) {
    return normalizedPath === "/orders" ? "/(tabs)" : ORDER_FLOW_ROUTES.exit;
  }

  if (normalizedPath.startsWith("/invoices")) {
    return normalizedPath === "/invoices" ? "/(tabs)" : INVOICE_FLOW_ROUTES.exit;
  }

  if (normalizedPath.startsWith("/shop")) {
    return "/(tabs)/shop";
  }

  if (normalizedPath.startsWith("/customers")) {
    return normalizedPath === "/customers" ? "/(tabs)" : "/customers";
  }

  if (normalizedPath.startsWith("/profile")) {
    return normalizedPath === "/profile" ? "/(tabs)" : "/more";
  }

  if (normalizedPath.startsWith("/analytics")) {
    return normalizedPath === "/analytics" ? "/(tabs)" : "/analytics";
  }

  if (normalizedPath.startsWith("/body-measurement")) {
    return normalizedPath === "/body-measurement" ? "/(tabs)" : "/body-measurement";
  }

  if (normalizedPath.startsWith("/cost-calculator")) {
    return normalizedPath === "/cost-calculator" ? "/(tabs)" : "/cost-calculator";
  }

  if (normalizedPath === "/welcome" || normalizedPath.startsWith("/business-onboarding")) {
    return normalizedPath === "/business-onboarding/step2"
      ? "/business-onboarding/step1"
      : "/welcome";
  }

  if (
    normalizedPath === "/pre-onboarding" ||
    normalizedPath === "/login" ||
    normalizedPath === "/register" ||
    normalizedPath === "/verify"
  ) {
    return "/pre-onboarding";
  }

  return "/(tabs)";
};
