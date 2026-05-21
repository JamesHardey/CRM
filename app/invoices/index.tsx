import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import { AppHeader } from "../../src/components/AppHeader";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { Ionicons } from "@expo/vector-icons";
import { useInvoices } from "../../src/hooks/useInvoices";
import { FAB } from "../../src/components/FAB";
import { SkeletonList } from "../../src/components/Skeleton";
import { SearchField } from "../../src/components/SearchField";
import { AccessRestrictedState } from "../../src/components/AccessRestrictedState";
import { useFeatureAccess } from "../../src/hooks/useFeatureAccess";
import { goBackWithFallback } from "../../src/utils/flow-navigation";
import {
  formatInvoiceMoney,
  getInvoiceFilterParams,
  getInvoiceStatusStyle,
  normalizeInvoice,
  NormalizedInvoice,
} from "../../src/utils/invoice";

const STATUS_FILTER = ["All", "Pending", "Partially Paid", "Fully Paid", "Overdue"];

export default function InvoicesScreen() {
  const router = useRouter();
  const {
    user,
    permissionsLoading,
    isBusinessOwner,
    canViewInvoices,
    canCreateInvoices,
  } = useFeatureAccess();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const {
    data: responseData,
    isLoading,
    refetch,
    isRefetching,
  } = useInvoices({
    ...getInvoiceFilterParams(activeFilter),
    ...(searchQuery ? { search: searchQuery } : {}),
  }, canViewInvoices);

  const invoices: NormalizedInvoice[] = Array.isArray(responseData?.invoices)
    ? responseData.invoices.map(normalizeInvoice)
    : [];

  const isEmpty =
    !isLoading &&
    invoices.length === 0 &&
    searchQuery.trim().length === 0 &&
    activeFilter === "All";

  if (user && permissionsLoading && !isBusinessOwner) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Invoices" onBack={() => goBackWithFallback(router, "/(tabs)")} />
        <View style={styles.loadingWrap}>
          <SkeletonList count={5} />
        </View>
      </SafeAreaView>
    );
  }

  if (user && !canViewInvoices) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Invoices" onBack={() => goBackWithFallback(router, "/(tabs)")} />
        <AccessRestrictedState
          title="Customer invoicing"
          message="Create, track, and follow up on invoices from this page when your role includes invoice access."
          icon="receipt-outline"
          actionLabel="Back to Home"
          onActionPress={() => goBackWithFallback(router, "/(tabs)")}
        />
      </SafeAreaView>
    );
  }

  const renderItem = ({ item }: { item: NormalizedInvoice }) => {
    const statusStyle = getInvoiceStatusStyle(item.status);
    const dueDate = item.dueDate
      ? new Date(item.dueDate).toLocaleDateString()
      : "N/A";

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push(`/invoices/${item.id}`)}
      >
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.customerName}>{item.customerName}</Text>
            <Text style={styles.invoiceNumber}>{item.invoiceNumber}</Text>
          </View>
          <View
            style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}
          >
            <Text style={[styles.statusText, { color: statusStyle.text }]}>
              {item.statusLabel}
            </Text>
          </View>
        </View>
        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.amountLabel}>Total Amount</Text>
            <Text style={styles.amountValue}>{formatInvoiceMoney(item.total, item.currency)}</Text>
          </View>
          <View style={styles.dateInfo}>
            <Text style={styles.dateLabel}>Due Date: {dueDate}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader 
        title="Invoices"
      />

      <View style={styles.content}>
        <SearchField
          containerStyle={styles.searchContainer}
          placeholder="Search by invoice number"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        <View style={styles.filterContainer}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            contentContainerStyle={styles.filterRow}
            style={styles.filterScrollView}
          >
            {STATUS_FILTER.map((status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.filterBtn,
                  activeFilter === status && styles.filterBtnActive,
                ]}
                onPress={() => setActiveFilter(status)}
              >
                <Text
                  style={[
                    styles.filterText,
                    activeFilter === status && styles.filterTextActive,
                  ]}
                >
                  {status}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {isEmpty ? (
          <View style={styles.emptyState}>
            <View style={styles.iconContainer}>
              <Ionicons name="receipt-outline" size={64} color="#D1D5DB" />
            </View>
            <Text style={styles.emptyTitle}>No Invoices yet</Text>
            <Text style={styles.emptySubtitle}>
              Create your first invoice to request payment from your customers
            </Text>
            {canCreateInvoices ? (
              <PrimaryButton
                title="+ New Invoice"
                onPress={() => router.push("/invoices/new")}
                style={styles.newBtn}
              />
            ) : null}
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            {isLoading ? (
              <SkeletonList count={5} />
            ) : (
              <FlatList
                data={invoices}
                renderItem={renderItem}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                refreshing={isRefetching}
                onRefresh={refetch}
                ListEmptyComponent={
                  <View style={{ padding: 24, alignItems: "center" }}>
                    <Text style={{ color: Colors.textSecondary }}>
                      No invoices found.
                    </Text>
                  </View>
                }
              />
            )}

            {canCreateInvoices ? (
              <FAB 
                onPress={() => router.push("/invoices/new")} 
                style={{ bottom: 80, right: 0 }}
              />
            ) : null}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  loadingWrap: {
    flex: 1,
    padding: 24,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 32,
  },
  newBtn: {
    width: "60%",
    height: 52,
  },
  searchContainer: {
    marginBottom: 20,
  },
  filterContainer: {
    marginBottom: 16,
  },
  filterScrollView: {
    marginHorizontal: -24,
  },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 24,
    gap: 8,
  },
  filterBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterBtnActive: {
    backgroundColor: Colors.gold,
    borderColor: Colors.gold,
  },
  filterText: {
    fontSize: 12,
    fontWeight: Typography.weights.medium,
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: Colors.white,
  },
  listContent: {
    gap: 16,
    paddingBottom: 80,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  customerName: {
    fontSize: 16,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 4,
  },
  invoiceNumber: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#FFFFFF",
  },
  amountLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  amountValue: {
    fontSize: 18,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  dateInfo: {
    alignItems: "flex-end",
  },
  dateLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
});
