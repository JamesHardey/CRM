import React, { useEffect, useMemo, useState } from "react";
import {
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import DateTimePicker, {
    DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { BarChart, LineChart, PieChart } from "react-native-chart-kit";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader } from "../../src/components/AppHeader";
import { CurrencySelector } from "../../src/components/CurrencySelector";
import { CurrencyToggler } from "../../src/components/CurrencyToggler";
import { FAB } from "../../src/components/FAB";
import { SkeletonDetail } from "../../src/components/Skeleton";
import { useMe, usePermissions } from "../../src/hooks/useAuth";
import { useSubscription } from "../../src/hooks/useSubscription";
import {
    useAnalyticsDashboard,
    useCustomerInsights,
    useOrderTrends,
    usePlaceOfOrder,
    useRevenue,
    useTopCustomers,
    useTopProducts,
    useVatStats,
} from "../../src/hooks/useAnalytics";
import { useAuthStore } from "../../src/stores/auth.store";
import { useCurrencyStore } from "../../src/stores/currency.store";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import {
    ANALYTICS_PERIOD_OPTIONS,
} from "../../src/utils/analytics-helpers";
import { goBackWithFallback } from "../../src/utils/flow-navigation";

const chartConfig = {
    backgroundGradientFrom: Colors.white,
    backgroundGradientTo: Colors.white,
    color: (opacity = 1) => `rgba(13, 150, 212, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(68, 64, 60, ${opacity})`,
    decimalPlaces: 0,
    strokeWidth: 2,
    propsForDots: {
        r: "4",
        strokeWidth: "2",
        stroke: Colors.gold,
    },
    propsForBackgroundLines: {
        stroke: "#E7E5E4",
        strokeDasharray: "",
    },
    barPercentage: 0.62,
};

const piePalette = [
    Colors.primary,
    Colors.gold,
    "#10B981",
    "#F97316",
    "#6366F1",
];

const formatShortDate = (value: string) =>
    new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
    }).format(new Date(value));

const formatChartAmount = (amount: string) => {
    const numericAmount = Number(amount) || 0;
    if (numericAmount >= 1000000) return `${(numericAmount / 1000000).toFixed(1)}M`;
    if (numericAmount >= 1000) return `${(numericAmount / 1000).toFixed(1)}K`;
    return `${Math.round(numericAmount)}`;
};

const getStatusLabel = (status?: string) => {
    const map: Record<string, string> = {
        pending: "Pending",
        in_progress: "In progress",
        completed: "Completed",
        delivered: "Delivered",
        cancelled: "Cancelled",
    };
    return map[status || ""] || (status ? status.replace(/_/g, " ") : "Unknown");
};

export default function AnalyticsDashboard() {
    const { width } = useWindowDimensions();
    const chartWidth = width - 88;
    const router = useRouter();
    const { features } = useSubscription();
    const storeUser = useAuthStore((state) => state.user);
    const { data: meUser } = useMe();
    const user = meUser || storeUser;
    const { data: permissions } = usePermissions(!!user);
    const { currentCurrency, setCurrency } = useCurrencyStore();
    const hasAnalyticsPlanAccess = features.viewAnalytics;
    const hasAnalyticsRoleAccess =
        !!user?.isBusinessOwner || !!permissions?.analytics?.view;
    const canAccessAnalytics =
        hasAnalyticsPlanAccess && hasAnalyticsRoleAccess;
    const analyticsRestriction = !canAccessAnalytics
        ? !hasAnalyticsPlanAccess
            ? {
                title: "Sales performance",
                message:
                    "Track revenue, orders, and customer trends from one place.",
                availability: "Available to accounts with analytics access",
                actionLabel: user?.isBusinessOwner ? "View Plan Details" : undefined,
                onActionPress: user?.isBusinessOwner
                    ? () => router.push("/profile/subscription")
                    : undefined,
            }
            : {
                title: "Sales performance",
                message:
                    "Track revenue, orders, and customer trends from one place.",
                availability: "Available to accounts with analytics access",
                actionLabel: undefined,
                onActionPress: undefined,
            }
        : null;
    const analyticsMaxDays =
        typeof features.analyticsMaxDays === "number" ? features.analyticsMaxDays : null;

    const periodOptions = useMemo(() => {
        return ANALYTICS_PERIOD_OPTIONS.filter((option) => {
            if (option.value === "custom") return analyticsMaxDays === null;
            if (analyticsMaxDays === null) return true;
            return option.maxDays !== null && option.maxDays <= analyticsMaxDays;
        });
    }, [analyticsMaxDays]);

    const [period, setPeriod] = useState(periodOptions[0]?.value || "7d");
    const [refreshTimestamp, setRefreshTimestamp] = useState(Date.now());
    const [isCurrencySelectorVisible, setIsCurrencySelectorVisible] = useState(false);
    const [customRange, setCustomRange] = useState(() => {
        const end = new Date();
        const start = new Date();
        start.setDate(start.getDate() - 7);
        return {
            startDate: start.toISOString(),
            endDate: end.toISOString(),
        };
    });
    const [pickerState, setPickerState] = useState<{
        field: "startDate" | "endDate";
        visible: boolean;
    }>({
        field: "startDate",
        visible: false,
    });

    useEffect(() => {
        if (!periodOptions.some((option) => option.value === period)) {
            setPeriod(periodOptions[0]?.value || "7d");
        }
    }, [period, periodOptions]);

    const rangeStart = period === "custom" ? customRange.startDate : undefined;
    const rangeEnd = period === "custom" ? customRange.endDate : undefined;

    const { data: dashboardData, isLoading: isDashboardLoading } =
        useAnalyticsDashboard(
            period,
            refreshTimestamp,
            rangeStart,
            rangeEnd,
            canAccessAnalytics,
        );
    const { data: revenueData = [] } = useRevenue(
        period,
        refreshTimestamp,
        rangeStart,
        rangeEnd,
        canAccessAnalytics,
    );
    const { data: topProducts = [] } = useTopProducts(
        period,
        refreshTimestamp,
        rangeStart,
        rangeEnd,
        canAccessAnalytics,
    );
    const { data: orderTrends = [] } = useOrderTrends(
        period,
        refreshTimestamp,
        rangeStart,
        rangeEnd,
        canAccessAnalytics,
    );
    const { data: insights } = useCustomerInsights(
        period,
        refreshTimestamp,
        rangeStart,
        rangeEnd,
        canAccessAnalytics,
    );
    const { data: topCustomers = [] } = useTopCustomers(
        period,
        refreshTimestamp,
        rangeStart,
        rangeEnd,
        canAccessAnalytics,
    );
    const { data: vatStats } = useVatStats(
        period,
        refreshTimestamp,
        rangeStart,
        rangeEnd,
        canAccessAnalytics,
    );
    const { data: placeOfOrder = [] } = usePlaceOfOrder(
        period,
        refreshTimestamp,
        rangeStart,
        rangeEnd,
        canAccessAnalytics,
    );

    const formatCurrency = (amount: number | string | undefined) => {
        const value =
            typeof amount === "string"
                ? Number.parseFloat(amount)
                : typeof amount === "number"
                    ? amount
                    : 0;

        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: currentCurrency || "NGN",
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(Number.isFinite(value) ? value : 0);
    };

    const revenueChartData = useMemo(() => {
        const points = revenueData.slice(-6);
        const normalizedPoints =
            points.length === 1
                ? [
                    points[0],
                    {
                        ...points[0],
                        date: new Date(
                            new Date(points[0].date).getTime() - 24 * 60 * 60 * 1000,
                        ).toISOString(),
                    },
                ]
                : points;

        const orderedPoints = [...normalizedPoints].sort(
            (a: any, b: any) =>
                new Date(a.date).getTime() - new Date(b.date).getTime(),
        );

        return {
            labels: orderedPoints.map((item: any, index: number) =>
                points.length === 1 && index === 0 ? "" : formatShortDate(item.date),
            ),
            datasets: [
                {
                    data:
                        orderedPoints.length > 0
                            ? orderedPoints.map((item: any) => Number(item.revenue) || 0)
                            : [0],
                },
            ],
        };
    }, [revenueData]);

    const trendChartData = useMemo(() => {
        const items = orderTrends.slice(0, 5);
        return {
            labels: items.length
                ? items.map((item: any) => getStatusLabel(item.status))
                : ["No data"],
            datasets: [
                {
                    data: items.length
                        ? items.map((item: any) => Number(item.count) || 0)
                        : [0],
                },
            ],
        };
    }, [orderTrends]);

    const maxTrendCount = useMemo(
        () =>
            orderTrends.length
                ? Math.max(...orderTrends.map((item: any) => Number(item.count) || 0), 0)
                : 0,
        [orderTrends],
    );

    const pieChartData = useMemo(() => {
        if (!placeOfOrder.length) {
            return [
                {
                    name: "No data",
                    revenue: 1,
                    color: Colors.grayMedium,
                    legendFontColor: Colors.textSecondary,
                    legendFontSize: 12,
                },
            ];
        }

        return placeOfOrder.slice(0, 5).map((item: any, index: number) => ({
            name: item.label || item.source || "Other",
            revenue: Number(item.totalRevenue) || 0,
            color: piePalette[index % piePalette.length],
            legendFontColor: Colors.textSecondary,
            legendFontSize: 12,
        }));
    }, [placeOfOrder]);

    const handleDateChange = (
        event: DateTimePickerEvent,
        selectedDate?: Date,
    ) => {
        if (Platform.OS !== "ios") {
            setPickerState((prev) => ({ ...prev, visible: false }));
        }

        if (event.type === "dismissed" || !selectedDate) {
            return;
        }

        setCustomRange((prev) => {
            const next = {
                ...prev,
                [pickerState.field]: selectedDate.toISOString(),
            };

            if (
                pickerState.field === "startDate" &&
                new Date(next.startDate) > new Date(next.endDate)
            ) {
                next.endDate = selectedDate.toISOString();
            }

            if (
                pickerState.field === "endDate" &&
                new Date(next.endDate) < new Date(next.startDate)
            ) {
                next.startDate = selectedDate.toISOString();
            }

            return next;
        });
    };

    if (isDashboardLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader
                    title="Sales Analytics"
                    onBack={() => goBackWithFallback(router, "/(tabs)")}
                    rightComponent={
                        <CurrencyToggler onPress={() => setIsCurrencySelectorVisible(true)} />
                    }
                />
                <SkeletonDetail sections={6} />
                <CurrencySelector
                    visible={isCurrencySelectorVisible}
                    onClose={() => setIsCurrencySelectorVisible(false)}
                    currentCurrency={currentCurrency}
                    onSelect={setCurrency}
                />
            </SafeAreaView>
        );
    }

    const totalRevenue = dashboardData?.totalRevenue || 0;
    const totalCollected = dashboardData?.totalCollected || 0;
    const totalOutstanding = dashboardData?.totalOutstanding || 0;
    const totalOrders = dashboardData?.totalOrders || 0;
    const totalCustomers = dashboardData?.totalCustomers || 0;
    const activeCustomers = insights?.activeCustomers ?? dashboardData?.activeCustomers ?? 0;
    const avgOrderValue = insights?.avgOrderValue ?? 0;

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader
                title="Sales Analytics"
                onBack={() => goBackWithFallback(router, "/(tabs)")}
                rightComponent={
                    <CurrencyToggler onPress={() => setIsCurrencySelectorVisible(true)} />
                }
            />

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {canAccessAnalytics ? (
                    <>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.periodTrack}
                    >
                        {periodOptions.map((option) => (
                            <TouchableOpacity
                                key={option.value}
                                style={[
                                    styles.periodBtn,
                                    period === option.value && styles.periodBtnActive,
                                ]}
                                onPress={() => setPeriod(option.value)}
                            >
                                <Text
                                    style={[
                                        styles.periodText,
                                        period === option.value && styles.periodTextActive,
                                    ]}
                                >
                                    {option.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    {analyticsMaxDays !== null ? (
                        <Text style={styles.periodHint}>
                            Your current plan supports analytics for up to {analyticsMaxDays} days.
                        </Text>
                    ) : null}

                    {period === "custom" ? (
                        <View style={styles.customRangeRow}>
                            <DateButton
                                label="Start"
                                value={customRange.startDate}
                                onPress={() =>
                                    setPickerState({ field: "startDate", visible: true })
                                }
                            />
                            <DateButton
                                label="End"
                                value={customRange.endDate}
                                onPress={() =>
                                    setPickerState({ field: "endDate", visible: true })
                                }
                            />
                            <TouchableOpacity
                                style={styles.applyButton}
                                onPress={() => setRefreshTimestamp(Date.now())}
                            >
                                <Text style={styles.applyButtonText}>Apply</Text>
                            </TouchableOpacity>
                        </View>
                    ) : null}

                    {pickerState.visible ? (
                        <DateTimePicker
                            value={new Date(customRange[pickerState.field])}
                            mode="date"
                            display={Platform.OS === "ios" ? "spinner" : "default"}
                            onChange={handleDateChange}
                        />
                    ) : null}

                    <Text style={styles.sectionTitle}>Sales Overview</Text>
                    <View style={styles.statGrid}>
                        <StatCard label="Total Revenue" value={formatCurrency(totalRevenue)} />
                        <StatCard label="Total Orders" value={totalOrders.toString()} />
                        <StatCard label="Payment Received" value={formatCurrency(totalCollected)} />
                        <StatCard label="Outstanding" value={formatCurrency(totalOutstanding)} />
                        <StatCard label="Avg. Order Value" value={formatCurrency(avgOrderValue)} />
                        <StatCard label="Total Customers" value={totalCustomers.toString()} />
                    </View>

                    <View style={styles.vatCard}>
                        <View>
                            <Text style={styles.vatLabel}>VAT in {currentCurrency}</Text>
                            <Text style={styles.vatValue}>
                                {formatCurrency(vatStats?.totalVat)}
                            </Text>
                        </View>
                        <View style={styles.vatMeta}>
                            <Text style={styles.vatMetaLabel}>Active customers</Text>
                            <Text style={styles.vatMetaValue}>{activeCustomers}</Text>
                        </View>
                    </View>

                    <AnalyticsCard
                        title={`Revenue Trend (${currentCurrency})`}
                        subtitle="Stored-currency sales over time"
                    >
                        {revenueData.length ? (
                            <LineChart
                                data={revenueChartData}
                                width={chartWidth}
                                height={220}
                                chartConfig={chartConfig}
                                bezier={revenueData.length > 2}
                                withInnerLines={false}
                                withOuterLines={false}
                                withVerticalLines={revenueData.length > 1}
                                fromZero
                                yAxisLabel=""
                                yAxisSuffix=""
                                formatYLabel={formatChartAmount}
                                style={styles.chart}
                            />
                        ) : (
                            <EmptyState message={`No ${currentCurrency} revenue data for this period`} />
                        )}
                    </AnalyticsCard>

                    <AnalyticsCard
                        title="Order Status Trend"
                        subtitle={`Orders recorded in ${currentCurrency}`}
                    >
                        {orderTrends.length ? (
                            <BarChart
                                data={trendChartData}
                                width={chartWidth}
                                height={220}
                                chartConfig={{
                                    ...chartConfig,
                                    color: (opacity = 1) => `rgba(193, 155, 46, ${opacity})`,
                                }}
                                fromZero
                                segments={maxTrendCount <= 1 ? 1 : Math.min(maxTrendCount, 4)}
                                showValuesOnTopOfBars
                                withInnerLines={false}
                                style={styles.chart}
                                yAxisLabel=""
                                yAxisSuffix=""
                            />
                        ) : (
                            <EmptyState message={`No ${currentCurrency} order trend data for this period`} />
                        )}
                    </AnalyticsCard>

                    <AnalyticsCard
                        title="Sales Channels"
                        subtitle={`Revenue split for ${currentCurrency} sales`}
                    >
                        {placeOfOrder.length ? (
                            <>
                                <PieChart
                                    data={pieChartData}
                                    width={chartWidth}
                                    height={180}
                                    accessor="revenue"
                                    backgroundColor="transparent"
                                    paddingLeft="8"
                                    absolute={false}
                                    chartConfig={chartConfig}
                                />
                                <View style={styles.metricList}>
                                    {placeOfOrder.slice(0, 5).map((item: any, index: number) => (
                                        <MetricRow
                                            key={`${item.label}-${index}`}
                                            label={item.label || item.source || "Other"}
                                            value={formatCurrency(item.totalRevenue)}
                                            detail={`${item.orderCount} orders`}
                                        />
                                    ))}
                                </View>
                            </>
                        ) : (
                            <EmptyState message={`No ${currentCurrency} sales channel data for this period`} />
                        )}
                    </AnalyticsCard>

                    <AnalyticsCard
                        title={`Top Products (${currentCurrency})`}
                        subtitle="Products ranked by revenue in the selected stored currency"
                    >
                        {topProducts.length ? (
                            topProducts.map((item: any, index: number) => (
                                <RankItem
                                    key={`${item.productName}-${index}`}
                                    rank={index + 1}
                                    name={item.productName}
                                    value={formatCurrency(item.totalRevenue)}
                                    subtitle={`${item.totalQuantity} sold`}
                                />
                            ))
                        ) : (
                            <EmptyState message={`No ${currentCurrency} product sales for this period`} />
                        )}
                    </AnalyticsCard>

                    <AnalyticsCard title="Customer Insights" subtitle="Global customer counts for the selected period">
                        <View style={styles.insightGrid}>
                            <InsightBox
                                icon="people-outline"
                                iconColor={Colors.primary}
                                label="Active Customers"
                                value={activeCustomers.toString()}
                            />
                            <InsightBox
                                icon="person-add-outline"
                                iconColor={Colors.success}
                                label="New Customers"
                                value={(insights?.newCustomersThisMonth || 0).toString()}
                            />
                        </View>
                    </AnalyticsCard>

                    <AnalyticsCard
                        title={`Top Customers (${currentCurrency})`}
                        subtitle="Customers ranked by spend in the selected stored currency"
                    >
                        {topCustomers.length ? (
                            topCustomers.map((item: any, index: number) => (
                                <CustomerItem
                                    key={`${item.id || item.name}-${index}`}
                                    name={item.name}
                                    value={formatCurrency(item.totalSpent)}
                                    count={`${item.orderCount} ${Number(item.orderCount) === 1 ? "order" : "orders"}`}
                                />
                            ))
                        ) : (
                            <EmptyState message={`No ${currentCurrency} customer spend for this period`} />
                        )}
                    </AnalyticsCard>

                    <View style={{ height: 120 }} />
                    </>
                ) : (
                    <AnalyticsLockedPreview
                        title={analyticsRestriction?.title || "Analytics is restricted"}
                        message={analyticsRestriction?.message || "Track revenue, orders, and customer trends from one place."}
                        availability={analyticsRestriction?.availability || "Available to accounts with analytics access"}
                        actionLabel={analyticsRestriction?.actionLabel}
                        onActionPress={analyticsRestriction?.onActionPress}
                    />
                )}
            </ScrollView>

            <FAB
                visible={canAccessAnalytics}
                icon="add"
                onPress={() => router.push("/analytics/record-sale")}
            />

            <CurrencySelector
                visible={isCurrencySelectorVisible}
                onClose={() => setIsCurrencySelectorVisible(false)}
                currentCurrency={currentCurrency}
                onSelect={(currency) => {
                    setCurrency(currency);
                    setRefreshTimestamp(Date.now());
                }}
            />
        </SafeAreaView>
    );
}

function AnalyticsCard({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle?: string;
    children: React.ReactNode;
}) {
    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.cardHeaderText}>
                    <Text style={styles.cardTitle}>{title}</Text>
                    {subtitle ? <Text style={styles.cardSubtitle}>{subtitle}</Text> : null}
                </View>
            </View>
            {children}
        </View>
    );
}

function AnalyticsLockedPreview({
    title,
    message,
    availability,
    actionLabel,
    onActionPress,
}: {
    title: string;
    message: string;
    availability: string;
    actionLabel?: string;
    onActionPress?: () => void;
}) {
    const { width } = useWindowDimensions();
    return (
        <View style={styles.lockedPreviewWrap}>
            <View style={styles.lockedPreviewInner}>
                <View style={styles.lockedPreviewSection}>
                    <View style={styles.lockedPreviewStatGrid}>
                        {["Total Revenue", "Total Orders", "Payment Received", "Outstanding"].map((label) => (
                            <View key={label} style={[styles.lockedPreviewStatBox, { width: (width - 52) / 2 }]}>
                                <Text style={styles.lockedPreviewStatLabel}>{label}</Text>
                                <Text style={styles.lockedPreviewStatValue}>••••</Text>
                            </View>
                        ))}
                    </View>
                </View>
                <View style={[styles.card, styles.lockedPreviewCard]}>
                    <View style={styles.lockedPreviewBars}>
                        {[58, 88, 72, 110, 94].map((barHeight, index) => (
                            <View
                                key={index}
                                style={[styles.lockedPreviewBar, { height: barHeight }]}
                            />
                        ))}
                    </View>
                </View>
                <View style={[styles.card, styles.lockedPreviewCard]}>
                    <View style={styles.lockedPreviewRow}>
                        <View style={styles.lockedPreviewDonut} />
                        <View style={styles.lockedPreviewLegend}>
                            {[0, 1, 2].map((item) => (
                                <View key={item} style={styles.lockedPreviewLegendRow}>
                                    <View style={styles.lockedPreviewLegendDot} />
                                    <View style={styles.lockedPreviewLegendText} />
                                </View>
                            ))}
                        </View>
                    </View>
                </View>
            </View>

            <View
                style={[
                    styles.lockedOverlay,
                    !actionLabel && styles.lockedOverlayCompact,
                ]}
            >
                <View style={styles.lockedOverlayIcon}>
                    <Ionicons name="bar-chart-outline" size={28} color={Colors.primary} />
                </View>
                <Text style={styles.lockedOverlayTitle}>{title}</Text>
                <Text style={styles.lockedOverlayMessage}>{message}</Text>
                <Text style={styles.lockedOverlayAvailability}>{availability}</Text>
                {actionLabel && onActionPress ? (
                    <TouchableOpacity style={styles.lockedOverlayButton} onPress={onActionPress}>
                        <Text style={styles.lockedOverlayButtonText}>{actionLabel}</Text>
                    </TouchableOpacity>
                ) : null}
            </View>
        </View>
    );
}

function StatCard({ label, value }: { label: string; value: string }) {
    const { width } = useWindowDimensions();
    return (
        <View style={[styles.statBox, { width: (width - 52) / 2 }]}>
            <Text style={styles.statBoxLabel}>{label}</Text>
            <Text style={styles.statBoxValue}>{value}</Text>
        </View>
    );
}

function RankItem({
    rank,
    name,
    value,
    subtitle,
}: {
    rank: number;
    name: string;
    value: string;
    subtitle: string;
}) {
    return (
        <View style={styles.rankItem}>
            <View style={styles.rankLeft}>
                <Text style={styles.rankNum}>{rank}</Text>
                <View>
                    <Text style={styles.rankName}>{name}</Text>
                    <Text style={styles.rankSubtitle}>{subtitle}</Text>
                </View>
            </View>
            <Text style={styles.rankValue}>{value}</Text>
        </View>
    );
}

function MetricRow({
    label,
    value,
    detail,
}: {
    label: string;
    value: string;
    detail: string;
}) {
    return (
        <View style={styles.metricRow}>
            <View>
                <Text style={styles.metricLabel}>{label}</Text>
                <Text style={styles.metricDetail}>{detail}</Text>
            </View>
            <Text style={styles.metricValue}>{value}</Text>
        </View>
    );
}

function InsightBox({
    icon,
    iconColor,
    label,
    value,
    fullWidth = false,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    iconColor: string;
    label: string;
    value: string;
    fullWidth?: boolean;
}) {
    return (
        <View style={[styles.insightBox, fullWidth && styles.insightBoxWide]}>
            <Ionicons name={icon} size={18} color={iconColor} />
            <Text style={styles.insightVal}>{value}</Text>
            <Text style={styles.insightLabel}>{label}</Text>
        </View>
    );
}

function CustomerItem({
    name,
    value,
    count,
}: {
    name: string;
    value: string;
    count: string;
}) {
    return (
        <View style={styles.customerItem}>
            <View>
                <Text style={styles.customerName}>{name}</Text>
                <Text style={styles.customerCount}>{count}</Text>
            </View>
            <Text style={styles.customerValue}>{value}</Text>
        </View>
    );
}

function EmptyState({ message }: { message: string }) {
    return (
        <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>{message}</Text>
        </View>
    );
}

function DateButton({
    label,
    value,
    onPress,
}: {
    label: string;
    value: string;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity style={styles.dateButton} onPress={onPress}>
            <Text style={styles.dateButtonLabel}>{label}</Text>
            <Text style={styles.dateButtonValue}>
                {new Intl.DateTimeFormat("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                }).format(new Date(value))}
            </Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 16,
    },
    periodTrack: {
        gap: 12,
        marginBottom: 20,
    },
    periodHint: {
        fontSize: 12,
        lineHeight: 18,
        color: Colors.textSecondary,
        marginTop: -8,
        marginBottom: 16,
    },
    periodBtn: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 999,
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    periodBtnActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    periodText: {
        fontSize: 12,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
    },
    periodTextActive: {
        color: Colors.white,
    },
    customRangeRow: {
        flexDirection: "row",
        gap: 10,
        marginBottom: 20,
        alignItems: "stretch",
    },
    dateButton: {
        flex: 1,
        padding: 14,
        borderRadius: 16,
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    dateButtonLabel: {
        fontSize: 11,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    dateButtonValue: {
        fontSize: 13,
        fontWeight: Typography.weights.semibold,
        color: Colors.text,
    },
    applyButton: {
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 18,
        borderRadius: 16,
        backgroundColor: Colors.gold,
    },
    applyButtonText: {
        color: Colors.white,
        fontWeight: Typography.weights.bold,
        fontSize: 13,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 14,
    },
    statGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: 16,
    },
    statBox: {
        backgroundColor: Colors.white,
        borderRadius: 18,
        padding: 16,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    statBoxLabel: {
        fontSize: 11,
        color: Colors.textSecondary,
        marginBottom: 8,
    },
    statBoxValue: {
        fontSize: 15,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    vatCard: {
        backgroundColor: Colors.white,
        borderRadius: 18,
        padding: 18,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 24,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    vatLabel: {
        fontSize: 11,
        color: Colors.primary,
        marginBottom: 4,
    },
    vatValue: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    vatMeta: {
        alignItems: "flex-end",
    },
    vatMetaLabel: {
        fontSize: 11,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    vatMetaValue: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    card: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        padding: 18,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 18,
    },
    cardHeader: {
        marginBottom: 14,
    },
    cardHeaderText: {
        gap: 4,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    cardSubtitle: {
        fontSize: 12,
        color: Colors.textSecondary,
        lineHeight: 18,
    },
    chart: {
        marginLeft: -14,
        borderRadius: 16,
    },
    metricList: {
        marginTop: 12,
        gap: 10,
    },
    metricRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: "#F1F5F9",
    },
    metricLabel: {
        fontSize: 14,
        fontWeight: Typography.weights.semibold,
        color: Colors.text,
    },
    metricDetail: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    metricValue: {
        fontSize: 13,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    rankItem: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: "#F1F5F9",
    },
    rankLeft: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        flex: 1,
    },
    rankNum: {
        width: 24,
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.gold,
    },
    rankName: {
        fontSize: 14,
        fontWeight: Typography.weights.semibold,
        color: Colors.text,
    },
    rankSubtitle: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    rankValue: {
        fontSize: 13,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    insightGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
    },
    insightBox: {
        flex: 1,
        minWidth: 130,
        padding: 16,
        borderRadius: 16,
        backgroundColor: "#F8FAFC",
        borderWidth: 1,
        borderColor: "#E2E8F0",
    },
    insightBoxWide: {
        width: "100%",
        flexBasis: "100%",
    },
    insightVal: {
        marginTop: 12,
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    insightLabel: {
        marginTop: 4,
        fontSize: 12,
        color: Colors.textSecondary,
        lineHeight: 18,
    },
    customerItem: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: "#F1F5F9",
    },
    customerName: {
        fontSize: 14,
        fontWeight: Typography.weights.semibold,
        color: Colors.text,
    },
    customerCount: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    customerValue: {
        fontSize: 13,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    emptyState: {
        paddingVertical: 28,
        alignItems: "center",
        justifyContent: "center",
    },
    emptyStateText: {
        fontSize: 13,
        color: Colors.textSecondary,
        textAlign: "center",
        lineHeight: 20,
    },
    lockedPreviewWrap: {
        position: "relative",
        paddingBottom: 32,
    },
    lockedPreviewInner: {
        opacity: 0.28,
    },
    lockedPreviewSection: {
        marginBottom: 18,
    },
    lockedPreviewStatGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
    },
    lockedPreviewStatBox: {
        backgroundColor: Colors.white,
        borderRadius: 18,
        padding: 16,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    lockedPreviewStatLabel: {
        fontSize: 11,
        color: Colors.textSecondary,
        marginBottom: 10,
    },
    lockedPreviewStatValue: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    lockedPreviewCard: {
        minHeight: 180,
    },
    lockedPreviewBars: {
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "space-between",
        gap: 12,
        flex: 1,
        paddingTop: 24,
    },
    lockedPreviewBar: {
        flex: 1,
        borderRadius: 999,
        backgroundColor: "#BFDBFE",
    },
    lockedPreviewRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        flex: 1,
    },
    lockedPreviewDonut: {
        width: 110,
        height: 110,
        borderRadius: 55,
        borderWidth: 16,
        borderColor: "#DBEAFE",
        borderTopColor: "#93C5FD",
        borderRightColor: "#FDE68A",
    },
    lockedPreviewLegend: {
        flex: 1,
        marginLeft: 20,
        gap: 14,
    },
    lockedPreviewLegendRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    lockedPreviewLegendDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: "#BFDBFE",
    },
    lockedPreviewLegendText: {
        flex: 1,
        height: 12,
        borderRadius: 999,
        backgroundColor: "#E7E5E4",
    },
    lockedOverlay: {
        position: "absolute",
        top: 88,
        left: 10,
        right: 10,
        backgroundColor: "rgba(255, 255, 255, 0.94)",
        borderRadius: 24,
        paddingHorizontal: 24,
        paddingVertical: 28,
        borderWidth: 1,
        borderColor: "#E7E5E4",
        alignItems: "center",
    },
    lockedOverlayCompact: {
        paddingVertical: 22,
    },
    lockedOverlayIcon: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: "#EFF6FF",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16,
    },
    lockedOverlayTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        textAlign: "center",
        marginBottom: 8,
    },
    lockedOverlayMessage: {
        fontSize: 14,
        lineHeight: 22,
        color: Colors.textSecondary,
        textAlign: "center",
    },
    lockedOverlayAvailability: {
        marginTop: 10,
        fontSize: 12,
        lineHeight: 18,
        color: Colors.textSecondary,
        textAlign: "center",
    },
    lockedOverlayButton: {
        marginTop: 20,
        minWidth: 170,
        height: 46,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: Colors.primary,
    },
    lockedOverlayButtonText: {
        color: Colors.white,
        fontSize: 14,
        fontWeight: Typography.weights.bold,
    },
});
