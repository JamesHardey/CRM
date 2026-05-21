import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useAuthStore } from "../stores/auth.store";
import subscriptionService, { Plan } from "../services/subscription.service";
import { useSubscriptionStore, PlanFeature } from "../stores/subscription.store";

export function useSubscriptionPlans(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["subscriptionPlans"],
    queryFn: () => subscriptionService.getPlans(),
    enabled: options?.enabled ?? true,
  });
}

export function useSubscriptionStatus() {
  const token = useAuthStore((state) => state.token);
  const syncFromStatus = useSubscriptionStore((state) => state.syncFromStatus);

  const query = useQuery({
    queryKey: ["subscriptionStatus"],
    queryFn: () => subscriptionService.getStatus(),
    enabled: !!token,
    retry: false,
  });

  useEffect(() => {
    if (query.data) {
      syncFromStatus(query.data as any);
    }
  }, [query.data, syncFromStatus]);

  return query;
}

export const useSubscription = () => {
  const {
    activePlan,
    features,
    isLoading,
    isPro,
    isTrial,
    daysLeft,
    status,
    currency,
    upgradeMessage,
    extraPaidSlots,
    nextPlan,
    refreshSubscription,
    checkGate,
    setPricingModalOpen,
    isPricingModalOpen,
  } = useSubscriptionStore();

  const checkLimit = (
    type: "customers" | "orders" | "invoices" | "products" | "measurements",
    currentCount: number,
  ) => {
    const allowed = checkGate(type, currentCount);
    if (!allowed) {
      setPricingModalOpen(
        true,
        `You have reached the ${type} limit on your current plan.`,
      );
      return false;
    }

    return true;
  };

  return {
    activePlan,
    features,
    isLoading,
    isPro,
    isTrial,
    daysLeft,
    status,
    currency,
    upgradeMessage,
    extraPaidSlots,
    nextPlan,
    refreshSubscription,
    checkGate,
    checkLimit,
    setPricingModalOpen,
    isPricingModalOpen,
    isStarter: activePlan === "Starter",
    isNano: activePlan === "Nano",
    isGrowth: activePlan === "Growth",
    isProfessional: activePlan === "Professional",
  };
};
