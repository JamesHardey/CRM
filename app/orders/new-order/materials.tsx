import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader } from "../../../src/components/AppHeader";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { SearchField } from "../../../src/components/SearchField";
import { Colors } from "../../../src/theme/colors";
import { Typography } from "../../../src/theme/typography";
import { useMaterials } from "../../../src/hooks/useMaterialInventory";
import { OrderMaterialUsage, useOrderStore } from "../../../src/stores/order.store";
import { getCustomerRouteParams, goBackWithFallback, ORDER_FLOW_ROUTES } from "../../../src/utils/flow-navigation";
import { MaterialItem } from "../../../src/types/inventory.types";
import { useToast } from "../../../src/components/Toast";

export default function OrderMaterialsScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const { customer, materials, setMaterials } = useOrderStore();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const trimmedSearch = search.trim();
  const { data, isLoading } = useMaterials({
    limit: "10",
    page: String(trimmedSearch ? 1 : page),
    ...(trimmedSearch ? { search: trimmedSearch } : {}),
  });

  const selectedById = useMemo(() => {
    return new Map(materials.map((item) => [item.materialId, item]));
  }, [materials]);

  const inventoryMaterials = data?.materials || [];
  const totalMaterials = trimmedSearch
    ? inventoryMaterials.length
    : (data?.pagination?.total ??
      data?.pagination?.globalTotal ??
      inventoryMaterials.length);
  const hasNextPage =
    !trimmedSearch &&
    (Boolean(data?.pagination?.hasNextPage) || inventoryMaterials.length === 10);
  const hasPreviousPage = page > 1;
  const shouldShowPagination = !trimmedSearch && totalMaterials >= 10;

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const updateMaterialQuantity = (material: MaterialItem, quantityText: string) => {
    const quantityUsed = Number(quantityText.replace(/[^0-9.]/g, ""));
    const stock = Number(material.stock ?? material.quantity ?? 0);

    if (!Number.isFinite(quantityUsed) || quantityUsed <= 0) {
      setMaterials(materials.filter((item) => item.materialId !== material.id));
      return;
    }

    const next: OrderMaterialUsage = {
      materialId: material.id,
      name: material.name,
      unit: material.unit,
      stock,
      quantityUsed,
    };

    const existing = selectedById.has(material.id);
    setMaterials(
      existing
        ? materials.map((item) => (item.materialId === material.id ? next : item))
        : [...materials, next],
    );
  };

  const handleContinue = () => {
    const overdrawn = materials.find((item) => item.quantityUsed > item.stock);
    if (overdrawn) {
      showToast({
        message: `${overdrawn.name} has only ${overdrawn.stock} ${overdrawn.unit} available.`,
        type: "error",
      });
      return;
    }

    router.push({
      pathname: ORDER_FLOW_ROUTES.measurement,
      params: getCustomerRouteParams(customer),
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Order Materials"
        onBack={() => goBackWithFallback(router, ORDER_FLOW_ROUTES.products)}
      />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Attach inventory usage</Text>
        <Text style={styles.subtitle}>
          Select materials used for this order. Stock is deducted when the order is created.
        </Text>

        <SearchField
          value={search}
          onChangeText={handleSearchChange}
          placeholder="Search materials"
          containerStyle={styles.searchContainer}
        />

        {isLoading ? (
          <ActivityIndicator color={Colors.primary} style={styles.loader} />
        ) : inventoryMaterials.length > 0 ? (
          inventoryMaterials.map((material) => {
            const selected = selectedById.get(material.id);
            const stock = Number(material.stock ?? material.quantity ?? 0);
            const isOverdrawn = Boolean(selected && selected.quantityUsed > stock);

            return (
              <View key={material.id} style={[styles.materialCard, isOverdrawn && styles.materialCardError]}>
                <View style={styles.materialHeader}>
                  <View style={styles.materialIcon}>
                    <Ionicons name="layers-outline" size={18} color={Colors.primary} />
                  </View>
                  <View style={styles.materialInfo}>
                    <Text style={styles.materialName}>{material.name}</Text>
                    <Text style={styles.materialMeta}>
                      {stock} {material.unit} available
                    </Text>
                  </View>
                </View>

                <View style={styles.quantityRow}>
                  <Text style={styles.quantityLabel}>Quantity used</Text>
                  <TextInput
                    style={[styles.quantityInput, isOverdrawn && styles.quantityInputError]}
                    keyboardType="numeric"
                    placeholder="0"
                    value={selected ? String(selected.quantityUsed) : ""}
                    onChangeText={(value) => updateMaterialQuantity(material, value)}
                  />
                </View>

                {isOverdrawn ? (
                  <Text style={styles.errorText}>
                    Cannot use more than available stock.
                  </Text>
                ) : null}
              </View>
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="cube-outline" size={44} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No materials found</Text>
            <Text style={styles.emptySubtitle}>
              You can still continue and create this order without inventory usage.
            </Text>
          </View>
        )}

        {shouldShowPagination ? (
          <View style={styles.paginationRow}>
            <TouchableOpacity
              style={[
                styles.paginationButton,
                !hasPreviousPage && styles.paginationButtonDisabled,
              ]}
              onPress={() => setPage((current) => Math.max(1, current - 1))}
              disabled={!hasPreviousPage}
            >
              <Ionicons
                name="chevron-back"
                size={16}
                color={hasPreviousPage ? Colors.text : "#9CA3AF"}
              />
              <Text
                style={[
                  styles.paginationButtonText,
                  !hasPreviousPage && styles.paginationButtonTextDisabled,
                ]}
              >
                Previous
              </Text>
            </TouchableOpacity>

            <View style={styles.paginationPill}>
              <Text style={styles.paginationText}>Page {page}</Text>
            </View>

            <TouchableOpacity
              style={[
                styles.paginationButton,
                !hasNextPage && styles.paginationButtonDisabled,
              ]}
              onPress={() => setPage((current) => current + 1)}
              disabled={!hasNextPage}
            >
              <Text
                style={[
                  styles.paginationButtonText,
                  !hasNextPage && styles.paginationButtonTextDisabled,
                ]}
              >
                Next
              </Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={hasNextPage ? Colors.text : "#9CA3AF"}
              />
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.skipButton}
          onPress={() => {
            setMaterials([]);
            router.push({
              pathname: ORDER_FLOW_ROUTES.measurement,
              params: getCustomerRouteParams(customer),
            });
          }}
        >
          <Text style={styles.skipText}>Skip inventory</Text>
        </TouchableOpacity>
        <PrimaryButton title="Continue to Measurement" onPress={handleContinue} />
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
  title: {
    fontSize: 18,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 20,
  },
  searchContainer: {
    marginBottom: 20,
  },
  loader: {
    marginTop: 40,
  },
  materialCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 12,
  },
  materialCardError: {
    borderColor: Colors.error,
  },
  materialHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  materialIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F1FAFE",
    alignItems: "center",
    justifyContent: "center",
  },
  materialInfo: {
    flex: 1,
  },
  materialName: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 3,
  },
  materialMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  quantityLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  quantityInput: {
    width: 110,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    textAlign: "right",
    fontSize: 15,
    color: Colors.text,
    fontWeight: Typography.weights.bold,
  },
  quantityInputError: {
    borderColor: Colors.error,
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    marginTop: 10,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 56,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    color: Colors.text,
    fontWeight: Typography.weights.bold,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  paginationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 12,
  },
  paginationPill: {
    minWidth: 84,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    backgroundColor: "#F8FAFC",
  },
  paginationButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minWidth: 112,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  paginationButtonDisabled: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E5E7EB",
  },
  paginationButtonText: {
    fontSize: 13,
    fontWeight: Typography.weights.medium,
    color: Colors.text,
  },
  paginationButtonTextDisabled: {
    color: "#9CA3AF",
  },
  paginationText: {
    fontSize: 13,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  footer: {
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 12,
  },
  skipButton: {
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  skipText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: Typography.weights.medium,
  },
});
