import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import {
  useInventoryAlerts,
  useInventoryStats,
  useMaterialCategories,
  useMaterials,
} from "../../src/hooks/useMaterialInventory";
import { MaterialCard } from "../../src/components/inventory/MaterialCard";
import { SearchField } from "../../src/components/SearchField";
import { AppHeader } from "../../src/components/AppHeader";
import { FAB } from "../../src/components/FAB";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { AccessRestrictedState } from "../../src/components/AccessRestrictedState";
import { useFeatureAccess } from "../../src/hooks/useFeatureAccess";
import { goBackWithFallback } from "../../src/utils/flow-navigation";

export default function InventoryScreen() {
  const router = useRouter();
  const {
    user,
    permissionsLoading,
    isBusinessOwner,
    canViewInventory,
    canCreateInventory,
  } = useFeatureAccess();
  const [search, setSearch] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const inventoryEnabled = canViewInventory;
  const { data, isLoading, refetch, isRefetching } = useMaterials(
    {
      ...(search ? { search } : {}),
      ...(selectedCategoryId ? { categoryId: selectedCategoryId } : {}),
      ...(lowStockOnly ? { lowStock: "true" } : {}),
    },
    inventoryEnabled,
  );
  const { data: stats } = useInventoryStats(inventoryEnabled);
  const { data: categories } = useMaterialCategories(inventoryEnabled);
  const { data: alertsData } = useInventoryAlerts({
    status: "active",
    unseenOnly: "true",
    limit: "5",
  }, inventoryEnabled);

  const materials = data?.materials || [];
  const filteredMaterials = materials;
  const activeAlerts = alertsData?.alerts || [];

  const onRefresh = () => {
    refetch();
  };

  if (user && permissionsLoading && !isBusinessOwner) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Inventory" onBack={() => goBackWithFallback(router, "/(tabs)")} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (user && !canViewInventory) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Inventory" onBack={() => goBackWithFallback(router, "/(tabs)")} />
        <AccessRestrictedState
          title="Inventory management"
          message="Track materials, stock levels, and low-stock alerts from one place when your role includes inventory access."
          icon="cube-outline"
          actionLabel="Back to Home"
          onActionPress={() => goBackWithFallback(router, "/(tabs)")}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Inventory" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} />
        }
      >
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Search materials"
          containerStyle={styles.searchContainer}
        />

        {activeAlerts.length > 0 ? (
          <TouchableOpacity
            style={styles.alertBanner}
            activeOpacity={0.8}
            onPress={() => setLowStockOnly(true)}
          >
            <View style={styles.alertIcon}>
              <Ionicons name="warning-outline" size={20} color={Colors.gold} />
            </View>
            <View style={styles.alertTextWrap}>
              <Text style={styles.alertTitle}>Low stock needs attention</Text>
              <Text style={styles.alertSubtitle}>
                {activeAlerts.length} material{activeAlerts.length === 1 ? "" : "s"} recently crossed reorder level.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.gold} />
          </TouchableOpacity>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <FilterChip
            label="All"
            active={!selectedCategoryId && !lowStockOnly}
            onPress={() => {
              setSelectedCategoryId("");
              setLowStockOnly(false);
            }}
          />
          <FilterChip
            label="Low stock"
            active={lowStockOnly}
            onPress={() => setLowStockOnly((current) => !current)}
          />
          {categories?.map((category: any) => (
            <FilterChip
              key={category.id}
              label={category.name}
              active={selectedCategoryId === category.id}
              onPress={() =>
                setSelectedCategoryId((current) =>
                  current === category.id ? "" : category.id,
                )
              }
            />
          ))}
        </ScrollView>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total Materials</Text>
            <Text style={styles.statValue}>{stats?.totalMaterials || materials.length}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Low Stock Items</Text>
            <Text style={[styles.statValue, { color: Colors.error }]}>
              {stats?.lowStockItems || materials.filter((m: any) => m.lowStock || m.stock <= m.reorderLevel).length}
            </Text>
          </View>
        </View>

        <View style={styles.listSection}>
          <Text style={styles.sectionTitle}>All Materials</Text>

          {isLoading ? (
            <ActivityIndicator size="large" color={Colors.primary} style={styles.loader} />
          ) : filteredMaterials.length > 0 ? (
            filteredMaterials.map((item: any) => (
              <MaterialCard
                key={item.id}
                material={item}
                onPress={(id) => router.push(`/inventory/${id}`)}
              />
            ))
          ) : (
            <EmptyState
              onAdd={
                canCreateInventory
                  ? () => router.push("/inventory/add-material")
                  : undefined
              }
            />
          )}
        </View>
      </ScrollView>

      <FAB 
        onPress={() => router.push("/inventory/add-material")} 
        visible={materials.length > 0 && canCreateInventory}
      />
    </SafeAreaView>
  );
}

function FilterChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.filterChip, active && styles.filterChipActive]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function EmptyState({ onAdd }: { onAdd?: () => void }) {
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <Ionicons name="layers-outline" size={64} color={Colors.textSecondary} opacity={0.3} />
      </View>
      <Text style={styles.emptyTitle}>No materials added yet.</Text>
      <Text style={styles.emptySubtitle}>
        Add materials to keep track of your inventory
      </Text>
      {onAdd ? (
        <PrimaryButton
          title="Add Materials"
          onPress={onAdd}
          style={styles.emptyBtn}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 100,
  },
  searchContainer: {
    marginBottom: 12,
  },
  alertBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FEFCE8",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(193, 155, 46, 0.22)",
    padding: 14,
    marginBottom: 14,
  },
  alertIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  alertTextWrap: {
    flex: 1,
  },
  alertTitle: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: Typography.weights.bold,
    marginBottom: 2,
  },
  alertSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  filterRow: {
    gap: 10,
    paddingBottom: 18,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: Typography.weights.semibold,
  },
  filterChipTextActive: {
    color: Colors.white,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.white,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  listSection: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 4,
  },
  loader: {
    marginTop: 40,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 60,
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    textAlign: "center",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyBtn: {
    paddingHorizontal: 24,
  },
});
