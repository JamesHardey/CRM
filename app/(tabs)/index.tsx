import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import { useProducts } from "../../src/hooks/useInventory";
import { useBusiness } from "../../src/hooks/useBusiness";
import { useMe, usePermissions } from "../../src/hooks/useAuth";
import { useAuthStore } from "../../src/stores/auth.store";
import { ProductItem } from "../../src/types/domain.types";
import { CurrencySelector } from "../../src/components/CurrencySelector";
import { CurrencyToggler } from "../../src/components/CurrencyToggler";
import {
  ProfileIcon,
  InvoiceIcon,
  MeasurementIcon,
  CalculatorIcon,
  InventoryIcon,
  OrderStatIcon,
  CustomerStatIcon,
} from "../../src/components/icons/DashboardIcons";
import {
  getCurrencySymbol,
  formatCurrencyAmount,
} from "../../src/utils/currency";
import { useAnalyticsDashboard } from "../../src/hooks/useAnalytics";
import { useCurrencyStore } from "../../src/stores/currency.store";
import { useAuth } from "../../src/hooks/useAuth";
import { useSubscription } from "../../src/hooks/useSubscription";

export default function DashboardScreen() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const [isCurrencyModalVisible, setCurrencyModalVisible] = useState(false);
  const storeUser = useAuthStore((state) => state.user);
  const { data: meUser } = useMe();
  const user = meUser || storeUser;
  const { data: permissions } = usePermissions(!!user);
  const { data: business, isLoading: isBusinessLoading } = useBusiness();
  const { data: productsData, isLoading: isProductsLoading } =
    useProducts() as {
      data?: {
        products?: ProductItem[];
        pagination?: { total?: number; globalTotal?: number };
      };
      isLoading: boolean;
    };
  const {
    checkGate,
    refreshSubscription,
    isLoading: isSubscriptionLoading,
  } = useSubscription();
  const hasAnalyticsPlanAccess = checkGate("viewAnalytics");
  const hasAnalyticsRoleAccess =
    !!user?.isBusinessOwner || !!permissions?.analytics?.view;
  const hasAnalyticsAccess =
    hasAnalyticsPlanAccess && hasAnalyticsRoleAccess;
  const { data: dashboardData, isLoading: isDashboardLoading } =
    useAnalyticsDashboard(
      "30 Days",
      0,
      undefined,
      undefined,
      hasAnalyticsAccess,
    );

  useEffect(() => {
    refreshSubscription(true);
  }, []);

  const totalProducts =
    productsData?.pagination?.globalTotal ||
    productsData?.pagination?.total ||
    productsData?.products?.length ||
    0;
  const shouldShowProductHero = !isProductsLoading && totalProducts === 0;
  const businessName = business?.name || user?.businessName || "Your business";

  const { currentCurrency, setCurrency } = useCurrencyStore();
  useEffect(() => {
    if (business?.mainCurrency && !currentCurrency)
      setCurrency(business.mainCurrency);
  }, [business?.mainCurrency]);

  const currencySymbol = getCurrencySymbol(currentCurrency || "USD");

  const stats = {
    revenue: dashboardData?.totalRevenue || 0,
    orders: dashboardData?.totalOrders || 0,
    customers: dashboardData?.totalCustomers || 0,
  };
  const showDashboardPlaceholder =
    !shouldShowProductHero && (isBusinessLoading || isSubscriptionLoading);
  const showAnalyticsSkeleton =
    !shouldShowProductHero &&
    !showDashboardPlaceholder &&
    hasAnalyticsAccess &&
    isDashboardLoading;
  const analyticsRestriction = !hasAnalyticsAccess
    ? !hasAnalyticsPlanAccess
      ? {
          title: "Sales performance",
          message:
            "Track revenue, orders, and customer trends from one place.",
          availability: "Available to accounts with analytics access",
          actionLabel: user?.isBusinessOwner ? "View Plan Details" : null,
          onPress: user?.isBusinessOwner
            ? () => router.push("/profile/subscription")
            : undefined,
        }
      : {
          title: "Sales performance",
          message:
            "Track revenue, orders, and customer trends from one place.",
          availability: "Available to accounts with analytics access",
          actionLabel: null,
          onPress: undefined,
        }
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.welcomeLabel}>Welcome back!</Text>
            <Text style={styles.businessNameDisplay} numberOfLines={1}>
              {businessName}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <CurrencyToggler onPress={() => setCurrencyModalVisible(true)} />
            <TouchableOpacity
              style={styles.profileIndicator}
              onPress={() => router.push("/more")}
            >
              <ProfileIcon size={24} />
            </TouchableOpacity>
          </View>
        </View>

        {showDashboardPlaceholder && <DashboardHeroPlaceholder />}

        {showAnalyticsSkeleton && <DashboardAnalyticsSkeleton />}

        {hasAnalyticsAccess &&
          !shouldShowProductHero &&
          !showDashboardPlaceholder &&
          !showAnalyticsSkeleton && (
            <View style={styles.analyticsSection}>
              <View style={styles.mainAnalyticsCard}>
                <Text style={styles.analyticLabel}>Total Revenue</Text>
                <Text style={styles.analyticValueBold}>
                  {`${currencySymbol}${stats.revenue.toLocaleString()}`}
                </Text>
              </View>
              <View style={styles.secondaryAnalyticsRow}>
                <View style={styles.secondaryAnalyticCard}>
                  <View style={styles.analyticIconCircle}>
                    <OrderStatIcon size={20} />
                  </View>
                  <Text style={styles.secondaryAnalyticLabel}>
                    Total Orders
                  </Text>
                  <Text style={styles.secondaryAnalyticValue}>{stats.orders}</Text>
                </View>
                <View style={styles.secondaryAnalyticCard}>
                  <View style={styles.analyticIconCircle}>
                    <CustomerStatIcon size={20} />
                  </View>
                  <Text style={styles.secondaryAnalyticLabel}>
                    Total Customers
                  </Text>
                  <Text style={styles.secondaryAnalyticValue}>
                    {stats.customers}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.viewAllAnalyticsBtn}
                onPress={() => router.push("/analytics")}
              >
                <Text style={styles.viewAllAnalyticsText}>
                  View All Analytics
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={Colors.primary}
                />
              </TouchableOpacity>
            </View>
          )}

        {!hasAnalyticsAccess &&
          !shouldShowProductHero &&
          !showDashboardPlaceholder &&
          !showAnalyticsSkeleton && (
            <View style={styles.subPromptCard}>
              <View
                style={[
                  styles.subPromptHeader,
                  !analyticsRestriction?.actionLabel && styles.subPromptHeaderCompact,
                ]}
              >
                <View style={styles.subPromptIcon}>
                  <Ionicons name="stats-chart" size={24} color={Colors.gold} />
                </View>
                <View style={styles.subPromptTextContent}>
                  <Text style={styles.subPromptTitle}>
                    {analyticsRestriction?.title}
                  </Text>
                  <Text style={styles.subPromptNote}>
                    {analyticsRestriction?.message}
                  </Text>
                  <Text style={styles.subPromptMeta}>
                    {analyticsRestriction?.availability}
                  </Text>
                </View>
              </View>
              {analyticsRestriction?.actionLabel ? (
                <TouchableOpacity
                  style={styles.subPromptBtn}
                  onPress={analyticsRestriction.onPress}
                >
                  <Text style={styles.subPromptBtnText}>
                    {analyticsRestriction.actionLabel}
                  </Text>
                  <Ionicons name="arrow-forward" size={16} color={Colors.white} />
                </TouchableOpacity>
              ) : null}
            </View>
          )}

        {shouldShowProductHero && (
          <View style={styles.figmaHeroCard}>
            <Text style={styles.figmaHeroTitle}>Add Your First Product!</Text>
            <Text style={styles.figmaHeroSubtitle}>
              Add products so customers can start placing order
            </Text>
            <TouchableOpacity
              style={styles.figmaAddProductBtn}
              onPress={() => router.push("/shop/add-product")}
            >
              <Ionicons name="add" size={20} color={Colors.white} />
              <Text style={styles.figmaAddProductText}>Add Product</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.quickAccessSection}>
          <Text style={styles.sessionTitle}>Quick Access</Text>
          <View style={styles.quickAccessGrid}>
            <QuickAccessItem
              icon={<InvoiceIcon size={28} />}
              label="Invoices"
              bgColor="#F5F3FF"
              onPress={() => router.push("/invoices")}
            />
            <QuickAccessItem
              icon={<MeasurementIcon size={28} />}
              label="Body Measurement"
              bgColor="#EFF6FF"
              onPress={() => router.push("/body-measurement")}
            />
            <QuickAccessItem
              icon={<CalculatorIcon size={28} />}
              label="Cost Calculator"
              bgColor="#F0FDF4"
              onPress={() => router.push("/cost-calculator")}
            />
            <QuickAccessItem
              icon={<InventoryIcon size={28} />}
              label="Inventory"
              bgColor="#FEFCE8"
              onPress={() => router.push("/inventory")}
            />
          </View>
        </View>
      </ScrollView>

      <CurrencySelector
        visible={isCurrencyModalVisible}
        onClose={() => setCurrencyModalVisible(false)}
        currentCurrency={currentCurrency}
        onSelect={(val) => setCurrency(val)}
      />
    </SafeAreaView>
  );
}

function DashboardHeroPlaceholder() {
  const [opacity] = useState(new Animated.Value(1));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.55,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();

    return () => {
      animation.stop();
    };
  }, [opacity]);

  return (
    <Animated.View style={[styles.heroPlaceholderCard, { opacity }]}>
      <View style={[styles.skeletonLine, styles.heroPlaceholderTitle]} />
      <View style={[styles.skeletonLine, styles.heroPlaceholderBody]} />
      <View style={[styles.skeletonLine, styles.heroPlaceholderBodyShort]} />
      <View style={styles.heroPlaceholderButton} />
    </Animated.View>
  );
}

function DashboardAnalyticsSkeleton() {
  const [opacity] = useState(new Animated.Value(1));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.55,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();

    return () => {
      animation.stop();
    };
  }, [opacity]);

  return (
    <Animated.View style={[styles.analyticsSection, { opacity }]}>
      <View style={styles.mainAnalyticsCard}>
        <View style={[styles.skeletonLine, styles.skeletonLabel]} />
        <View style={[styles.skeletonLine, styles.skeletonValue]} />
      </View>
      <View style={styles.secondaryAnalyticsRow}>
        <View style={styles.secondaryAnalyticCard}>
          <View style={styles.skeletonIcon} />
          <View style={[styles.skeletonLine, styles.skeletonSmallLabel]} />
          <View style={[styles.skeletonLine, styles.skeletonSmallValue]} />
        </View>
        <View style={styles.secondaryAnalyticCard}>
          <View style={styles.skeletonIcon} />
          <View style={[styles.skeletonLine, styles.skeletonSmallLabel]} />
          <View style={[styles.skeletonLine, styles.skeletonSmallValue]} />
        </View>
      </View>
      <View style={styles.skeletonButton} />
    </Animated.View>
  );
}

function QuickAccessItem({
  icon,
  label,
  bgColor,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  bgColor: string;
  onPress?: () => void;
}) {
  const { width } = useWindowDimensions();
  return (
    <TouchableOpacity style={[styles.gridItem, { width: (width - 40 - 12) / 2 }]} onPress={onPress}>
      <View style={[styles.gridIconContainer, { backgroundColor: bgColor }]}>
        {icon}
      </View>
      <Text style={styles.gridLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 140,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    paddingRight: 12,
  },
  welcomeLabel: {
    fontSize: 20,
    fontWeight: Typography.weights.bold,
    color: "#000000",
    lineHeight: 26,
  },
  businessNameDisplay: {
    fontSize: 18,
    fontWeight: Typography.weights.medium,
    color: Colors.primary,
    marginTop: 4,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexShrink: 0,
    paddingTop: 2,
    marginLeft: "auto",
  },
  currencySelector: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 40,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
  },
  currencyText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  profileIndicator: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  analyticsSection: {
    marginBottom: 20,
    gap: 10,
  },
  mainAnalyticsCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  analyticLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  analyticValueBold: {
    fontSize: 28,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  secondaryAnalyticsRow: {
    flexDirection: "row",
    gap: 12,
  },
  secondaryAnalyticCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  analyticIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  secondaryAnalyticLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  secondaryAnalyticValue: {
    fontSize: 20,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  viewAllAnalyticsBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 25,
    paddingVertical: 10,
    marginTop: 4,
  },
  viewAllAnalyticsText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  figmaHeroCard: {
    backgroundColor: "#FCFAF2",
    borderWidth: 1,
    borderColor: "#D4AF37",
    borderRadius: 20,
    padding: 14,
    marginTop: 24,
    marginBottom: 32,
    height: 136,
  },
  figmaHeroTitle: {
    fontWeight: Typography.weights.medium,
    color: "#1C1917",
  },
  figmaHeroSubtitle: {
    fontSize: 12,
    color: "#1C1917",
    marginBottom: 16,
    marginTop: 10,
  },
  figmaAddProductBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    minWidth: 73,
    paddingHorizontal: 14,
    borderRadius: 100,
    alignSelf: "flex-start",
  },
  figmaAddProductText: {
    fontSize: 12,
    fontWeight: Typography.weights.semibold,
    color: Colors.white,
  },
  sessionTitle: {
    fontSize: 14,
    fontWeight: Typography.weights.medium,
    color: Colors.text,
    marginBottom: 16,
  },
  quickAccessGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  quickAccessSection: {
    marginTop: 4,
  },
  gridItem: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    paddingVertical: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  gridIconContainer: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  gridLabel: {
    fontSize: 14,
    fontWeight: Typography.weights.medium,
    color: Colors.text,
    textAlign: "center",
  },
  skeletonLine: {
    backgroundColor: "#E7EDF3",
    borderRadius: 999,
  },
  skeletonLabel: {
    width: 96,
    height: 12,
    marginBottom: 14,
  },
  skeletonValue: {
    width: "62%",
    height: 30,
  },
  skeletonIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E7EDF3",
    marginBottom: 12,
  },
  skeletonSmallLabel: {
    width: "65%",
    height: 10,
    marginBottom: 10,
  },
  skeletonSmallValue: {
    width: "45%",
    height: 22,
  },
  skeletonButton: {
    height: 46,
    borderRadius: 25,
    backgroundColor: "#E7EDF3",
    marginTop: 4,
  },
  heroPlaceholderCard: {
    marginBottom: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    padding: 20,
  },
  heroPlaceholderTitle: {
    width: "42%",
    height: 14,
    marginBottom: 14,
  },
  heroPlaceholderBody: {
    width: "90%",
    height: 12,
    marginBottom: 10,
  },
  heroPlaceholderBodyShort: {
    width: "68%",
    height: 12,
    marginBottom: 18,
  },
  heroPlaceholderButton: {
    width: 120,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#E7EDF3",
  },
  subPromptCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  subPromptHeader: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 20,
    alignItems: "center",
  },
  subPromptHeaderCompact: {
    marginBottom: 0,
  },
  subPromptIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FEFCE8",
    alignItems: "center",
    justifyContent: "center",
  },
  subPromptTextContent: {
    flex: 1,
  },
  subPromptTitle: {
    fontSize: 16,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 4,
  },
  subPromptNote: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  subPromptMeta: {
    marginTop: 8,
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  subPromptBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
  },
  subPromptBtnText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
});
