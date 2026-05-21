import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BottomSheetModal } from "../BottomSheetModal";
import { Colors } from "../../theme/colors";
import { Typography } from "../../theme/typography";
import { formatCurrencyAmount } from "../../utils/currency";
import { useSubscription } from "../../hooks/useSubscription";
import { useSubscriptionPlans } from "../../hooks/useSubscription";
import { useViewerLocation } from "../../hooks/useViewerLocation";
import {
  SUBSCRIPTION_INTERVALS,
  PLAN_FEATURES,
  PLAN_DESCRIPTIONS,
} from "../../constants/subscription";

const PLAN_DISPLAY_ORDER = [
  "Starter",
  "Nano",
  "Growth",
  "Professional",
] as const;

export const PricingModal: React.FC = () => {
  const {
    isPricingModalOpen,
    setPricingModalOpen,
    activePlan,
    isTrial,
    currency: storeCurrency,
    upgradeMessage,
  } = useSubscription();

  const { data: plans, isLoading } = useSubscriptionPlans({
    enabled: isPricingModalOpen,
  });
  const { detectedCurrency } = useViewerLocation();
  const [selectedInterval, setSelectedInterval] = useState("monthly");
  const resolvedCurrency = storeCurrency || detectedCurrency || "USD";
  const normalizedPlans = useMemo(() => {
    const apiPlans = Array.isArray(plans) ? [...plans] : [];
    const hasStarter = apiPlans.some((plan) => plan?.name === "Starter");
    const withStarter = hasStarter
      ? apiPlans
      : [
          {
            id: "starter-id",
            name: "Starter",
            description: "Essential tools for small businesses.",
          },
          ...apiPlans,
        ];

    return withStarter.sort((left, right) => {
      const leftIndex = PLAN_DISPLAY_ORDER.indexOf(
        left?.name as (typeof PLAN_DISPLAY_ORDER)[number],
      );
      const rightIndex = PLAN_DISPLAY_ORDER.indexOf(
        right?.name as (typeof PLAN_DISPLAY_ORDER)[number],
      );
      const normalizedLeftIndex =
        leftIndex === -1 ? PLAN_DISPLAY_ORDER.length : leftIndex;
      const normalizedRightIndex =
        rightIndex === -1 ? PLAN_DISPLAY_ORDER.length : rightIndex;

      return normalizedLeftIndex - normalizedRightIndex;
    });
  }, [plans]);

  const renderPlanCard = (plan: any) => {
    const prices = Array.isArray(plan.prices) ? plan.prices : [];
    const price =
      prices.find(
        (p: any) =>
          p.interval === selectedInterval && p.currency === resolvedCurrency,
      ) ||
      prices.find((p: any) => p.interval === selectedInterval) ||
      prices[0];
    if (!price && plan.name !== "Starter") return null;

    const isCurrent = activePlan === plan.name;
    const isProfessional = plan.name === "Professional";
    const isStarter = plan.name === "Starter";

    return (
      <View
        key={plan.id || plan.name}
        style={[styles.planCard, plan.name === "Growth" && styles.popularCard]}
      >
        {plan.name === "Growth" && (
          <View style={styles.popularBadge}>
            <Text style={styles.popularBadgeText}>MOST POPULAR CHOICE</Text>
          </View>
        )}

        <View style={styles.planBadgeRow}>
          <View
            style={[
              styles.typeBadge,
              plan.name === "Professional"
                ? styles.enterpriseBadge
                : styles.essentialBadge,
            ]}
          >
            <Text
              style={[
                styles.typeBadgeText,
                plan.name === "Professional" && styles.whiteText,
              ]}
            >
              {plan.name === "Starter"
                ? "Essential"
                : plan.name === "Professional"
                  ? "Enterprise"
                  : plan.name}
            </Text>
          </View>
        </View>

        <Text style={styles.planName}>{plan.name}</Text>
        <Text style={styles.planDescription}>
          {PLAN_DESCRIPTIONS[plan.name as keyof typeof PLAN_DESCRIPTIONS] ||
            plan.description}
        </Text>

        <View style={styles.priceContainer}>
          {plan.name === "Professional" ? (
            <Text style={styles.priceText}>Custom</Text>
          ) : (
            <>
              <Text style={styles.priceText}>
                {plan.name === "Starter"
                  ? formatCurrencyAmount(0, resolvedCurrency)
                  : formatCurrencyAmount(price.amount, price.currency)}
              </Text>
              <Text style={styles.intervalText}>
                {plan.name === "Starter" ? "/forever" : `/ ${selectedInterval}`}
              </Text>
            </>
          )}
        </View>

        {!isStarter && (
          <View
            style={[
              styles.availabilityBadge,
              isCurrent && !isTrial
                ? styles.availabilityBadgeCurrent
                : styles.availabilityBadgeLocked,
            ]}
          >
            <Text
              style={[
                styles.availabilityBadgeText,
                isCurrent && !isTrial
                  ? styles.availabilityBadgeTextCurrent
                  : styles.availabilityBadgeTextLocked,
              ]}
            >
              {isProfessional
                ? "Contact Sales"
                : isCurrent && !isTrial
                  ? "Current Plan"
                  : "Manage on web"}
            </Text>
          </View>
        )}

        <View style={styles.featuresList}>
          {(PLAN_FEATURES[plan.name as keyof typeof PLAN_FEATURES] || []).map(
            (feature, i) => (
              <View key={i} style={styles.featureItem}>
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={plan.name === "Starter" ? "#94A3B8" : Colors.primary}
                />
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ),
          )}
        </View>
      </View>
    );
  };

  return (
    <BottomSheetModal
      visible={isPricingModalOpen}
      onClose={() => setPricingModalOpen(false)}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Plans</Text>
          <Text style={styles.subtitle}>
            Review what each plan includes.
          </Text>
        </View>

        {upgradeMessage ? (
          <View style={styles.noticeCard}>
            <Ionicons
              name="information-circle"
              size={18}
              color={Colors.primary}
            />
            <Text style={styles.noticeText}>{upgradeMessage}</Text>
          </View>
        ) : null}

        <View style={styles.intervalSelector}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.intervalContent}
          >
            {SUBSCRIPTION_INTERVALS.map((interval) => (
              <TouchableOpacity
                key={interval.id}
                style={[
                  styles.intervalBtn,
                  selectedInterval === interval.id &&
                    styles.selectedIntervalBtn,
                ]}
                onPress={() => setSelectedInterval(interval.id)}
              >
                <Text
                  style={[
                    styles.intervalBtnText,
                    selectedInterval === interval.id &&
                      styles.selectedIntervalBtnText,
                  ]}
                >
                  {interval.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <ScrollView
            style={styles.plansScroll}
            contentContainerStyle={styles.plansContent}
            showsVerticalScrollIndicator={false}
          >
            {normalizedPlans.map(renderPlanCard)}

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Plan changes are managed outside the mobile app.
              </Text>
            </View>
          </ScrollView>
        )}
      </View>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 500,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  noticeCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    backgroundColor: "#EFF6FF",
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.text,
  },
  title: {
    fontSize: 22,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  intervalSelector: {
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    marginBottom: 8,
  },
  intervalContent: {
    paddingHorizontal: 16,
    gap: 6,
    justifyContent: "center",
    flexGrow: 1,
  },
  intervalBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  selectedIntervalBtn: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  intervalBtnText: {
    fontSize: 13,
    fontWeight: Typography.weights.bold,
    color: Colors.textSecondary,
  },
  selectedIntervalBtnText: {
    color: Colors.white,
  },
  loadingContainer: {
    height: 300,
    justifyContent: "center",
    alignItems: "center",
  },
  plansScroll: {
    flex: 1,
  },
  plansContent: {
    padding: 20,
    gap: 16,
  },
  planCard: {
    backgroundColor: Colors.white,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    position: "relative",
  },
  popularCard: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  popularBadge: {
    position: "absolute",
    top: -12,
    right: 24,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  popularBadgeText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: Typography.weights.bold,
  },
  planHeader: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    alignItems: "center",
  },
  planBadgeRow: {
    marginBottom: 12,
    alignItems: "flex-start",
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
  },
  essentialBadge: {
    backgroundColor: "#F1F5F9",
  },
  enterpriseBadge: {
    backgroundColor: "#0F172A",
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
    color: Colors.textSecondary,
    textTransform: "uppercase",
  },
  whiteText: {
    color: Colors.white,
  },
  planName: {
    fontSize: 24,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 4,
  },
  planDescription: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 20,
    lineHeight: 18,
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "baseline",
    marginBottom: 24,
  },
  priceText: {
    fontSize: 36,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  intervalText: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginLeft: 4,
  },
  availabilityBadge: {
    minHeight: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    paddingHorizontal: 16,
    borderWidth: 1,
  },
  availabilityBadgeCurrent: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E2E8F0",
  },
  availabilityBadgeLocked: {
    backgroundColor: "#F1F8FC",
    borderColor: "#D9EEF9",
  },
  availabilityBadgeText: {
    fontSize: 13,
    fontWeight: Typography.weights.bold,
    textAlign: "center",
  },
  availabilityBadgeTextCurrent: {
    color: Colors.text,
  },
  availabilityBadgeTextLocked: {
    color: Colors.primary,
  },
  subscribeBtn: {
    backgroundColor: Colors.primary,
    height: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  webActionBtn: {
    backgroundColor: Colors.primary,
  },
  professionalBtn: {
    backgroundColor: "#0F172A",
  },
  subscribeBtnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: Typography.weights.bold,
  },
  currentBtn: {
    backgroundColor: "#F1F5F9",
  },
  currentBtnText: {
    color: Colors.textSecondary,
  },
  webActionBtnText: {
    color: Colors.white,
  },
  featuresList: {
    gap: 14,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  featureText: {
    fontSize: 14,
    color: Colors.text,
  },
  footer: {
    paddingVertical: 32,
    alignItems: "center",
  },
  footerText: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: "center",
  },
});
