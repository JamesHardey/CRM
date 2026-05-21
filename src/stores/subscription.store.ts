import { create } from "zustand";
import subscriptionService from "../services/subscription.service";

export interface QuantitativeLimit {
  limit?: number;
  unlimited: boolean;
  period?: "monthly" | "lifetime" | "annual";
}

export interface PlanFeature {
  customers: QuantitativeLimit | number | "unlimited";
  orders: QuantitativeLimit | number | "unlimited";
  invoices: QuantitativeLimit | number | "unlimited";
  products: QuantitativeLimit | number | "unlimited";
  measurements: QuantitativeLimit | number | "unlimited";
  canDownloadPdf: boolean;
  hasEmailNotifications: boolean;
  viewAnalytics: boolean;
  analyticsMaxDays?: number;
  hasMultiUserAccess: boolean;
  hasMultiplePhoneNumbers: boolean;
  hasMultipleCurrencies: boolean;
  canUploadVideo: boolean;
  maxFreeStaff?: number;
  pricePerExtraStaffNGN?: number;
  pricePerExtraStaffUSD?: number;
}

export const STARTER_FEATURES: PlanFeature = {
  customers: { limit: 20, unlimited: false },
  orders: { limit: 5, unlimited: false, period: "monthly" },
  invoices: { limit: 5, unlimited: false, period: "monthly" },
  products: { limit: 10, unlimited: false },
  measurements: { unlimited: true },
  canDownloadPdf: false,
  hasEmailNotifications: false,
  viewAnalytics: false,
  hasMultiUserAccess: false,
  hasMultiplePhoneNumbers: false,
  hasMultipleCurrencies: false,
  canUploadVideo: false,
};

export interface SubscriptionStatusPayload {
  hasSubscription: boolean;
  subscription: {
    status: "base" | "trialing" | "active" | "attention" | "cancelled" | "expired" | "non_renewing";
    plan: {
      name: string;
      features: Record<string, any>;
    };
    amount: number;
    currency: "NGN" | "USD" | "GBP";
    currentPeriodEnd: string | null;
    trialEndDate: string | null;
    isTrial: boolean;
    daysLeft: number;
    extraPaidSlots?: number;
    nextPlan?: {
      name: string;
      scheduledFor: string;
    } | null;
  } | null;
}

const buildFallbackSubscriptionState = () => ({
  activePlan: "Starter" as const,
  status: "none" as const,
  features: STARTER_FEATURES,
  expiryDate: null,
  currency: null,
  isPro: false,
  isPaying: false,
  isTrial: false,
  daysLeft: 0,
  upgradeMessage: undefined,
  extraPaidSlots: 0,
  nextPlan: null,
});

const mapSubscriptionState = (response?: SubscriptionStatusPayload | null) => {
  const sub = response?.subscription;

  if (response?.hasSubscription && sub) {
    const expiry = sub.currentPeriodEnd || sub.trialEndDate;
    let calculatedDaysLeft = sub.daysLeft;

    if ((!calculatedDaysLeft || calculatedDaysLeft === 0) && expiry) {
      const now = new Date();
      const end = new Date(expiry);
      const diffTime = end.getTime() - now.getTime();
      calculatedDaysLeft = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    }

    return {
      activePlan: sub.plan.name as SubscriptionState["activePlan"],
      status: sub.status,
      features: sub.plan.features as PlanFeature,
      expiryDate: expiry,
      currency: sub.currency || null,
      isPro: sub.plan.name !== "Starter",
      isPaying:
        sub.status === "active" ||
        sub.status === "non_renewing" ||
        sub.status === "attention",
      isTrial: sub.isTrial,
      daysLeft: calculatedDaysLeft,
      upgradeMessage: undefined,
      extraPaidSlots: sub.extraPaidSlots || 0,
      nextPlan: sub.nextPlan || null,
    };
  }

  return buildFallbackSubscriptionState();
};

interface SubscriptionState {
  isLoading: boolean;
  activePlan: "Starter" | "Free Trial" | "Nano" | "Growth" | "Professional";
  status: "base" | "trialing" | "active" | "attention" | "cancelled" | "expired" | "non_renewing" | "none";
  features: PlanFeature;
  expiryDate: string | null;
  currency: "NGN" | "USD" | "GBP" | null;
  isPro: boolean;
  isPaying: boolean;
  isTrial: boolean;
  daysLeft: number;
  isPricingModalOpen: boolean;
  upgradeMessage?: string;
  extraPaidSlots: number;
  nextPlan: {
    name: string;
    scheduledFor: string;
  } | null;

  refreshSubscription: (silent?: boolean) => Promise<void>;
  syncFromStatus: (response?: SubscriptionStatusPayload | null) => void;
  checkGate: (feature: keyof PlanFeature, usage?: number) => boolean;
  setPricingModalOpen: (open: boolean, message?: string) => void;
}

export const useSubscriptionStore = create<SubscriptionState>((set, get) => ({
  isLoading: true,
  activePlan: "Starter",
  status: "none",
  features: STARTER_FEATURES,
  expiryDate: null,
  currency: null,
  isPro: false,
  isPaying: false,
  isTrial: false,
  daysLeft: 0,
  isPricingModalOpen: false,
  upgradeMessage: undefined,
  extraPaidSlots: 0,
  nextPlan: null,

  syncFromStatus: (response) => {
    set({
      ...mapSubscriptionState(response),
      isLoading: false,
    });
  },

  refreshSubscription: async (silent?: boolean) => {
    if (!silent) set({ isLoading: true });
    try {
      const response = await subscriptionService.getStatus();
      set({
        ...mapSubscriptionState(response),
        isLoading: false,
      });
    } catch (error) {
      console.error("Subscription refresh failed:", error);
      set({
        ...buildFallbackSubscriptionState(),
        isLoading: false,
      });
    }
  },

  checkGate: (feature: keyof PlanFeature, usage?: number) => {
    const features = get().features;
    const limitConfig = features[feature];

    if (typeof limitConfig === "boolean") {
      return limitConfig;
    }

    if (limitConfig === "unlimited") {
      return true;
    }

    if (typeof limitConfig === "object" && limitConfig !== null) {
      if ("unlimited" in limitConfig && (limitConfig as any).unlimited === true) {
        return true;
      }
      if ("limit" in limitConfig && usage !== undefined) {
        return usage < (limitConfig.limit as number);
      }
    }

    if (typeof limitConfig === "number" && usage !== undefined) {
      return usage < limitConfig;
    }

    return false;
  },

  setPricingModalOpen: (open: boolean, message?: string) => {
    set({
      isPricingModalOpen: open,
      upgradeMessage: open ? message : undefined,
    });
  },
}));
