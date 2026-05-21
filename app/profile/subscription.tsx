import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import { AppHeader } from "../../src/components/AppHeader";
import { SkeletonDetail } from "../../src/components/Skeleton";
import { AccessRestrictedState } from "../../src/components/AccessRestrictedState";
import { Ionicons } from "@expo/vector-icons";
import { goBackWithFallback } from "../../src/utils/flow-navigation";
import {
  useSubscriptionPlans,
  useSubscriptionStatus,
  useSubscription,
} from "../../src/hooks/useSubscription";
import { useMe } from "../../src/hooks/useAuth";
import { useViewerLocation } from "../../src/hooks/useViewerLocation";
import subscriptionService from "../../src/services/subscription.service";

import {
  SUBSCRIPTION_INTERVALS,
  PLAN_FEATURES,
  PLAN_DESCRIPTIONS,
  PLAN_LEVELS,
} from "../../src/constants/subscription";
import { formatCurrencyAmount } from "../../src/utils/currency";
import { formatSubscriptionDate } from "../../src/utils/subscription";

export default function ManageSubscriptionScreen() {
  const router = useRouter();
  const { data: user } = useMe();
  const [billingCycle, setBillingCycle] = useState("monthly");

  const { data: plans, isLoading: isPlansLoading } = useSubscriptionPlans();
  const {
    data: statusData,
    isLoading: isStatusLoading,
    refetch: refetchStatus,
  } = useSubscriptionStatus();
  const { refreshSubscription } = useSubscription();
  const { detectedCurrency } = useViewerLocation();
  const {
    data: invoices = [],
    isLoading: isInvoicesLoading,
    refetch: refetchInvoices,
  } = useQuery({
    queryKey: ["subscriptionInvoices"],
    queryFn: () => subscriptionService.getInvoices(),
  });
  const recentInvoices = invoices.slice(0, 5);
  const resolvedCurrency =
    statusData?.subscription?.currency || detectedCurrency || "USD";

  useFocusEffect(
    useCallback(() => {
      void Promise.all([
        refreshSubscription(true),
        refetchStatus(),
        refetchInvoices(),
      ]);
    }, [refreshSubscription, refetchInvoices, refetchStatus]),
  );

  const currentSubscription = statusData?.subscription;
  const currentStatus = currentSubscription?.status || "none";
  const currentPlanName = currentSubscription?.plan?.name || "Starter";
  const isCurrentPlanActive = currentSubscription?.status === "active";
  const isCurrentPlanTrialing = currentSubscription?.status === "trialing";
  const maxFreeStaff =
    typeof currentSubscription?.plan?.features?.maxFreeStaff === "number"
      ? currentSubscription.plan.features.maxFreeStaff
      : 0;
  const extraPaidSlots = currentSubscription?.extraPaidSlots || 0;
  const displayedPlanName = isCurrentPlanTrialing
    ? "Free Trial"
    : currentPlanName;
  const planDescription = isCurrentPlanTrialing
    ? "Explore premium tools during your trial before choosing a paid plan."
    : currentPlanName === "Starter"
      ? "Essential tools for getting started, with room to upgrade as your business grows."
      : currentPlanName === "Nano"
        ? "Built for growing independent tailors who need more flexibility and better visibility."
        : currentPlanName === "Growth"
          ? "Advanced automation and business analytics for scaling brands."
          : "Enterprise-grade tools for larger teams and more complex operations.";
  const cardTheme = isCurrentPlanTrialing
    ? {
        backgroundColor: "#FFFBEB",
        borderColor: "#FDE68A",
        labelColor: "#B45309",
        titleColor: "#92400E",
        bodyColor: "#B45309",
      }
    : currentPlanName === "Starter"
      ? {
          backgroundColor: "#F8FAFC",
          borderColor: "#CBD5E1",
          labelColor: Colors.textSecondary,
          titleColor: Colors.text,
          bodyColor: Colors.textSecondary,
        }
      : {
          backgroundColor: "#F0F9FF",
          borderColor: "#B9E6FE",
          labelColor: "#0284C7",
          titleColor: "#0369A1",
          bodyColor: "#0369A1",
        };
  const expiryText = !currentSubscription
    ? "No active subscription"
    : isCurrentPlanTrialing
      ? `${currentSubscription.daysLeft || 0} days left in trial`
      : currentSubscription.nextPlan?.scheduledFor
        ? `${currentSubscription.nextPlan.name} starts on ${formatSubscriptionDate(currentSubscription.nextPlan.scheduledFor)}`
        : null;
  const expiryLabel = !currentSubscription
    ? null
    : isCurrentPlanTrialing
      ? (() => {
          const trialEnd = formatSubscriptionDate(
            currentSubscription.currentPeriodEnd ||
              currentSubscription.trialEndDate,
          );
          return trialEnd ? `Trial ends on ${trialEnd}` : null;
        })()
      : currentSubscription.nextPlan?.scheduledFor
        ? (() => {
            const scheduledDate = formatSubscriptionDate(
              currentSubscription.nextPlan?.scheduledFor,
            );
            return scheduledDate ? `Plan changes on ${scheduledDate}` : null;
          })()
        : (() => {
            const periodEnd = formatSubscriptionDate(
              currentSubscription.currentPeriodEnd,
            );
            if (!periodEnd) {
              return null;
            }

            return currentSubscription.status === "non_renewing"
              ? `Plan ends on ${periodEnd}`
              : `Next billing date ${periodEnd}`;
          })();
  const statusBadgeStyle =
    currentStatus === "active"
      ? styles.activeBadge
      : currentStatus === "trialing"
        ? styles.trialBadge
        : currentStatus === "non_renewing"
          ? styles.nonRenewingBadge
          : currentStatus === "cancelled"
            ? styles.cancelledBadge
            : currentStatus === "past_due"
              ? styles.pastDueBadge
              : currentStatus === "expired"
                ? styles.expiredBadge
                : styles.defaultStatusBadge;
  const statusTextStyle =
    currentStatus === "active"
      ? styles.activeText
      : currentStatus === "trialing"
        ? styles.trialText
        : currentStatus === "non_renewing"
          ? styles.nonRenewingText
          : currentStatus === "cancelled"
            ? styles.cancelledText
            : currentStatus === "past_due"
              ? styles.pastDueText
              : currentStatus === "expired"
                ? styles.expiredText
                : styles.defaultStatusText;

  const sortedPlans = [...(plans || [])].sort((a, b) => {
    return (PLAN_LEVELS[a.name] || 0) - (PLAN_LEVELS[b.name] || 0);
  });

  if (user && !user.isBusinessOwner) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader
          title="Manage Subscription"
          onBack={() => goBackWithFallback(router, "/more")}
        />
        <AccessRestrictedState
          title="Subscription access is for business owners"
          message="Only the business owner can view plan details, renewal status, and billing actions on mobile."
          icon="card-outline"
          actionLabel="Back to More"
          onActionPress={() => goBackWithFallback(router, "/more")}
        />
      </SafeAreaView>
    );
  }

  if (isPlansLoading || isStatusLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader
          title="Manage Subscription"
          onBack={() => goBackWithFallback(router, "/more")}
        />
        <SkeletonDetail sections={3} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Manage Subscription"
        onBack={() => goBackWithFallback(router, "/more")}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.planCard,
            {
              backgroundColor: cardTheme.backgroundColor,
              borderColor: cardTheme.borderColor,
            },
          ]}
        >
          <View style={styles.planHeader}>
            <View>
              <Text style={[styles.planLabel, { color: cardTheme.labelColor }]}>
                Current Plan
              </Text>
              <Text style={[styles.planName, { color: cardTheme.titleColor }]}>
                {displayedPlanName}
              </Text>
            </View>
            {isCurrentPlanActive ? (
              <View style={[styles.statusBadgeBase, statusBadgeStyle]}>
                <Text style={[styles.statusTextBase, statusTextStyle]}>
                  Active
                </Text>
              </View>
            ) : (
              <View style={[styles.statusBadgeBase, statusBadgeStyle]}>
                <Text style={[styles.statusTextBase, statusTextStyle]}>
                  {currentSubscription?.status
                    ? currentSubscription.status.replace("_", " ")
                    : "Starter"}
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.planDesc, { color: cardTheme.bodyColor }]}>
            {planDescription}
          </Text>
          {expiryText ? (
            <View style={styles.expiryRow}>
              <Ionicons
                name="time-outline"
                size={16}
                color={Colors.textSecondary}
              />
              <Text style={styles.expiryText}>{expiryText}</Text>
            </View>
          ) : null}
          {expiryLabel ? (
            <View style={styles.expiryRow}>
              <Ionicons
                name="calendar-outline"
                size={16}
                color={Colors.textSecondary}
              />
              <Text style={styles.expiryText}>{expiryLabel}</Text>
            </View>
          ) : null}
        </View>

        {currentPlanName === "Professional" ? (
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Team Capacity</Text>
            <Text style={styles.infoBody}>
              Your plan includes {maxFreeStaff} staff seats and {extraPaidSlots} extra
              paid slot{extraPaidSlots === 1 ? "" : "s"}.
            </Text>
          </View>
        ) : null}

        <View style={styles.upgradeSection}>
          <Text style={styles.upgradeTitle}>Plans</Text>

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
                    billingCycle === interval.id && styles.selectedIntervalBtn,
                  ]}
                  onPress={() => setBillingCycle(interval.id)}
                >
                  <Text
                    style={[
                      styles.intervalBtnText,
                      billingCycle === interval.id &&
                        styles.selectedIntervalBtnText,
                    ]}
                  >
                    {interval.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {sortedPlans.map((plan) => {
            const isPremiumTheme = plan.name === "Professional";
            const isGrowthPlan = plan.name === "Growth";
            const isCurrentPlan = currentPlanName === plan.name;
            const isStarterPlan = plan.name === "Starter";

            const matchedPrice =
              plan.prices?.find(
                (p) =>
                  p.interval === billingCycle &&
                  p.currency === resolvedCurrency,
              ) ||
              plan.prices?.find((p) => p.interval === billingCycle) ||
              plan.prices?.[0];

            const priceAmount = matchedPrice ? matchedPrice.amount : 0;
            const priceCurrency = matchedPrice
              ? matchedPrice.currency
              : resolvedCurrency;

            const features =
              PLAN_FEATURES[plan.name as keyof typeof PLAN_FEATURES] || [];

            return (
              <View
                key={plan.id}
                style={[
                  styles.tierCard,
                  isPremiumTheme ? styles.premiumCard : styles.proCard,
                ]}
              >
                {isGrowthPlan && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularBadgeText}>
                      MOST POPULAR CHOICE
                    </Text>
                  </View>
                )}
                <Text
                  style={[
                    styles.tierName,
                    isPremiumTheme && styles.premiumText,
                  ]}
                >
                  {plan.name}
                </Text>
                <Text
                  style={[
                    styles.tierPrice,
                    isPremiumTheme && styles.premiumText,
                  ]}
                >
                  {plan.name === "Professional"
                    ? "Custom"
                    : plan.name === "Starter"
                      ? "₦0"
                      : formatCurrencyAmount(priceAmount, priceCurrency)}
                  <Text
                    style={
                      isPremiumTheme ? styles.premiumCycle : styles.tierCycle
                    }
                  >
                    {plan.name === "Starter"
                      ? "/forever"
                      : `/${billingCycle === "monthly" ? "mo" : billingCycle}`}
                  </Text>
                </Text>
                <Text
                  style={[
                    styles.tierDesc,
                    isPremiumTheme && styles.premiumTextDesc,
                  ]}
                >
                  {PLAN_DESCRIPTIONS[
                    plan.name as keyof typeof PLAN_DESCRIPTIONS
                  ] || plan.description}
                </Text>

                <View style={styles.featureList}>
                  {features.map((feature: string, idx) => (
                    <View key={feature + idx} style={styles.featureItem}>
                      <View
                        style={[
                          styles.featureDot,
                          plan.name === "Starter"
                            ? styles.starterFeatureDot
                            : isPremiumTheme
                              ? styles.premiumFeatureDot
                              : styles.paidFeatureDot,
                        ]}
                      />
                      <Text
                        style={[
                          styles.featureText,
                          isPremiumTheme && styles.premiumText,
                        ]}
                      >
                        {feature}
                      </Text>
                    </View>
                  ))}
                </View>

                {!isStarterPlan && (
                  <View
                    style={[
                      styles.planAvailabilityBadge,
                      isCurrentPlan && !isCurrentPlanTrialing
                        ? styles.planAvailabilityBadgeCurrent
                        : styles.planAvailabilityBadgeLocked,
                    ]}
                  >
                    <Text
                      style={[
                        styles.planAvailabilityText,
                        isCurrentPlan && !isCurrentPlanTrialing
                          ? styles.planAvailabilityTextCurrent
                          : styles.planAvailabilityTextLocked,
                      ]}
                    >
                      {isCurrentPlan && !isCurrentPlanTrialing
                        ? "Current Plan"
                        : plan.name === "Professional"
                          ? "Contact Sales"
                          : "Manage on web"}
                    </Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        <View style={styles.mobilePolicyNote}>
          <Ionicons name="desktop-outline" size={18} color={Colors.primary} />
          <Text style={styles.mobilePolicyNoteText}>
            Plan changes are managed on web.
          </Text>
        </View>

        <View style={styles.historySection}>
          <Text style={styles.historyTitle}>Billing History</Text>
          {isInvoicesLoading ? (
            <Text style={styles.historyEmpty}>Loading billing activity...</Text>
          ) : invoices.length === 0 ? (
            <Text style={styles.historyEmpty}>No billing activity yet.</Text>
          ) : (
            <>
              {recentInvoices.map((invoice) => {
                const invoiceDate = formatSubscriptionDate(
                  invoice.paidAt || invoice.createdAt,
                );
                const amountLabel =
                  typeof invoice.amount === "number" && invoice.currency
                    ? formatCurrencyAmount(invoice.amount, invoice.currency)
                    : "Amount unavailable";
                const invoiceLink =
                  invoice.invoiceUrl ||
                  invoice.hostedInvoiceUrl ||
                  invoice.downloadUrl ||
                  null;

                return (
                  <View key={invoice.id} style={styles.historyCard}>
                    <View style={styles.historyRow}>
                      <View style={styles.historyTextBlock}>
                        <Text style={styles.historyAmount}>{amountLabel}</Text>
                        <Text style={styles.historyMeta}>
                          {(invoice.status || "unknown").replace("_", " ")}
                          {invoiceDate ? ` • ${invoiceDate}` : ""}
                        </Text>
                      </View>
                      {invoiceLink ? (
                        <TouchableOpacity onPress={() => Linking.openURL(invoiceLink)}>
                          <Text style={styles.historyLink}>Open</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                );
              })}
              {invoices.length > 5 ? (
                <Text style={styles.historyLimitText}>
                  Showing recent 5 payments
                </Text>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 24,
    paddingBottom: 60,
  },
  planCard: {
    backgroundColor: "#F0F9FF",
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: "#B9E6FE",
    marginBottom: 32,
  },
  planHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  planLabel: {
    fontSize: 12,
    color: "#0284C7",
    marginBottom: 4,
  },
  planName: {
    fontSize: 24,
    fontWeight: Typography.weights.bold,
    color: "#0369A1",
  },
  activeBadge: {
    backgroundColor: "#DCFCE7",
    borderColor: "#BBF7D0",
  },
  activeText: {
    color: "#166534",
  },
  trialBadge: {
    backgroundColor: "#DBEAFE",
    borderColor: "#93C5FD",
  },
  trialText: {
    color: "#1D4ED8",
  },
  nonRenewingBadge: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },
  nonRenewingText: {
    color: "#B45309",
  },
  cancelledBadge: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },
  cancelledText: {
    color: "#B45309",
  },
  pastDueBadge: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },
  pastDueText: {
    color: "#B45309",
  },
  expiredBadge: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },
  expiredText: {
    color: "#B45309",
  },
  defaultStatusBadge: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },
  defaultStatusText: {
    color: "#B45309",
  },
  statusBadgeBase: {
    maxWidth: "55%",
    minHeight: 32,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  statusTextBase: {
    fontSize: 12,
    fontWeight: Typography.weights.bold,
    textTransform: "capitalize",
    flexShrink: 1,
    textAlign: "center",
  },
  planDesc: {
    fontSize: 14,
    color: "#0369A1",
    lineHeight: 22,
    marginBottom: 16,
  },
  expiryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  expiryText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  upgradeSection: {
    marginTop: 8,
  },
  mobilePolicyNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: "#F7FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 20,
    marginBottom: 28,
  },
  mobilePolicyNoteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.text,
    fontWeight: Typography.weights.medium,
  },
  planAvailabilityBadge: {
    minHeight: 54,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    marginTop: 8,
  },
  planAvailabilityBadgeCurrent: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E2E8F0",
  },
  planAvailabilityBadgeLocked: {
    backgroundColor: "#F1F8FC",
    borderColor: "#D9EEF9",
  },
  planAvailabilityText: {
    fontSize: 13,
    fontWeight: Typography.weights.bold,
    textAlign: "center",
  },
  planAvailabilityTextCurrent: {
    color: Colors.text,
  },
  planAvailabilityTextLocked: {
    color: Colors.primary,
  },
  infoCard: {
    marginBottom: 24,
    padding: 18,
    borderRadius: 18,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 6,
  },
  infoBody: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textSecondary,
  },
  upgradeTitle: {
    fontSize: 20,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 16,
  },
  intervalSelector: {
    marginBottom: 24,
  },
  intervalContent: {
    gap: 8,
  },
  intervalBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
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
  tierCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1.5,
  },
  proCard: {
    backgroundColor: Colors.white,
    borderColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  popularBadge: {
    position: "absolute",
    top: -12,
    right: 24,
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  popularBadgeText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: Typography.weights.bold,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  tierName: {
    fontSize: 22,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 8,
  },
  tierPrice: {
    fontSize: 36,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 12,
  },
  tierCycle: {
    fontSize: 16,
    fontWeight: Typography.weights.medium,
    color: Colors.textSecondary,
  },
  tierDesc: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginBottom: 28,
    lineHeight: 22,
  },
  featureList: {
    gap: 18,
    marginBottom: 32,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  featureDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 7,
  },
  starterFeatureDot: {
    backgroundColor: "#94A3B8",
  },
  paidFeatureDot: {
    backgroundColor: Colors.primary,
  },
  premiumFeatureDot: {
    backgroundColor: "#FFD700",
  },
  featureText: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: Typography.weights.medium,
    flex: 1,
  },
  upgradeTierBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    height: 56,
  },
  starterTierBtn: {
    backgroundColor: "#E5E7EB",
  },
  starterTierBtnText: {
    color: "#6B7280",
  },
  premiumCard: {
    backgroundColor: "#0F172A",
    borderColor: "#1E293B",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.4,
    shadowRadius: 32,
    elevation: 12,
  },
  premiumText: {
    color: Colors.white,
  },
  premiumCycle: {
    fontSize: 16,
    fontWeight: Typography.weights.medium,
    color: "#94A3B8",
  },
  premiumTextDesc: {
    color: "#94A3B8",
  },
  premiumBtn: {
    backgroundColor: Colors.white,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#FFF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  premiumBtnText: {
    color: "#0F172A",
    fontSize: 16,
    fontWeight: Typography.weights.bold,
  },
  historySection: {
    marginTop: 8,
    marginBottom: 24,
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 14,
  },
  historyEmpty: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  historyCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  historyTextBlock: {
    flex: 1,
  },
  historyAmount: {
    fontSize: 15,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 4,
  },
  historyMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    textTransform: "capitalize",
  },
  historyLink: {
    fontSize: 13,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  historyLimitText: {
    fontSize: 11,
    color: Colors.textSecondary,
    textAlign: "center",
    fontStyle: "italic",
    marginTop: 2,
  },
});
