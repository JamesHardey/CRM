import React, { useRef, useState } from "react";
import {
  Animated,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Colors } from "../../../src/theme/colors";
import { Typography } from "../../../src/theme/typography";
import { Ionicons } from "@expo/vector-icons";
import { FAB } from "../../../src/components/FAB";
import { useCustomers } from "../../../src/hooks/useCustomers";
import { CustomerItem } from "../../../src/types/domain.types";
import { SkeletonList } from "../../../src/components/Skeleton";
import { SearchField } from "../../../src/components/SearchField";
import { formatCurrencyAmount } from "../../../src/utils/currency";

export default function CustomersScreen() {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const fabScale = useRef(new Animated.Value(1)).current;

  const {
    data,
    isLoading,
    refetch,
    isRefetching,
  } = useCustomers({
    ...(activeFilter !== "All" ? { status: activeFilter.toLowerCase() } : {}),
    ...(searchQuery ? { search: searchQuery } : {}),
  });
  const responseData = data?.data;
  const customers = responseData?.customers || [];
  const showCenteredCreateCta =
    !isLoading && customers.length === 0 && searchQuery.trim().length === 0;
  const animateFab = (toValue: number) => {
    Animated.timing(fabScale, {
      toValue,
      duration: 160,
      useNativeDriver: true,
    }).start();
  };

  const filters = ["All", "Active", "VIP", "New"];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "New":
        return "#0284C7";
      case "VIP":
        return "#D946EF";
      case "Active":
        return "#16A34A";
      default:
        return Colors.textSecondary;
    }
  };

  const getVisibleSpendEntries = (customer: CustomerItem) => {
    const entries = Object.entries(customer.totalSpentByCurrency || {})
      .filter(([, amount]) => Number(amount) > 0)
      .sort(([a], [b]) => a.localeCompare(b));

    return {
      entries: entries.slice(0, 3),
      remainingCount: Math.max(entries.length - 3, 0),
    };
  };

  const renderItem = ({ item }: { item: CustomerItem }) => {
    const spendSummary = getVisibleSpendEntries(item);

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push(`/customers/${item.id}`)}
      >
        <View style={styles.avatar}>
          <Ionicons name="person" size={20} color={Colors.primary} />
        </View>
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{item.name}</Text>
            <Text
              style={[styles.statusTag, { color: getStatusColor(item.statusLabel) }]}
            >
              {item.statusLabel}
            </Text>
          </View>
          <Text style={styles.subtext}>
            {item.phone || item.email || "No contact info"}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.orderText}>
              {item.orderCount} {item.orderCount === 1 ? "Order" : "Orders"}
            </Text>
            <View style={styles.spendColumn}>
              {spendSummary.entries.length ? (
                <>
                  {spendSummary.entries.map(([currency, amount]) => (
                    <Text
                      key={`${item.id}-${currency}`}
                      style={styles.spendText}
                    >
                      {formatCurrencyAmount(Number(amount), currency)}
                    </Text>
                  ))}
                  {spendSummary.remainingCount > 0 ? (
                    <Text style={styles.moreSpendText}>
                      +{spendSummary.remainingCount} more
                    </Text>
                  ) : null}
                </>
              ) : (
                <Text style={styles.moreSpendText}>No spend yet</Text>
              )}
            </View>
          </View>
        </View>
        <Ionicons
          name="chevron-forward"
          size={20}
          color={Colors.textSecondary}
          style={{ marginTop: 32 }}
        />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Customers</Text>
        <SearchField
          containerStyle={styles.searchContainer}
          placeholder="Search by name, phone, email"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.filterContainer}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            contentContainerStyle={styles.filterRow}
            style={styles.filterScrollView}
          >
            {filters.map((f) => (
              <TouchableOpacity
                key={f}
                style={[
                  styles.filterChip,
                  activeFilter === f && styles.filterChipActive,
                ]}
                onPress={() => setActiveFilter(f)}
              >
                <Text
                  style={[
                    styles.filterText,
                    activeFilter === f && styles.filterTextActive,
                  ]}
                >
                  {f}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {isLoading ? (
          <SkeletonList count={6} withAvatar />
        ) : (
          <FlatList
            data={customers}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            refreshing={isRefetching}
            onRefresh={refetch}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconContainer}>
                  <Ionicons name="people-outline" size={48} color={Colors.textSecondary} />
                </View>
                <Text style={styles.emptyTitle}>
                  {searchQuery ? "No matching customers" : "No customers found"}
                </Text>
                <Text style={styles.emptySub}>
                  {searchQuery
                    ? "Try a different name, phone, or email."
                    : "Add your regular customers here to quickly create orders for them."}
                </Text>
                {!searchQuery && (
                  <TouchableOpacity
                    style={styles.createBtn}
                    onPress={() => router.push("/customers/new")}
                  >
                    <Ionicons name="add" size={20} color={Colors.white} />
                    <Text style={styles.createBtnText}>Add Customer</Text>
                  </TouchableOpacity>
                )}
              </View>
            }
          />
        )}
      </View>
      {!showCenteredCreateCta ? (
        <FAB onPress={() => router.push("/customers/new")} />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    padding: 24,
    paddingBottom: 16,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 16,
  },
  searchContainer: {},
  filterContainer: {
    marginBottom: 16,
  },
  filterScrollView: {
  
  },
  filterRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  filterChip: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  filterChipActive: {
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
    padding: 24,
    gap: 16,
    paddingBottom: 140,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F1FAFE",
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
    marginLeft: 12,
  },
  nameRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  name: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  statusTag: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
    paddingHorizontal: 4,
  },
  headerRight: {
    padding: 8,
  },
  subtext: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  orderText: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  metaRow: {
    marginTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  spendColumn: {
    alignItems: "flex-end",
    gap: 2,
    flexShrink: 0,
  },
  spendText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: Typography.weights.semibold,
  },
  moreSpendText: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    marginTop: 60,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 8,
  },
  emptySub: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 24,
  },
  createBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    height: 52,
    width: "60%",
    borderRadius: 100,
  },
  createBtnText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
});
