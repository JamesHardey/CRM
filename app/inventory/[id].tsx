import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import { AppHeader } from "../../src/components/AppHeader";
import { 
  useMaterial, 
  useStockMovements, 
  useAdjustStock,
  useDeleteMaterial,
} from "../../src/hooks/useMaterialInventory";
import { StockAdjustModal } from "../../src/components/inventory/StockAdjustModal";
import { DeleteConfirmModal } from "../../src/components/DeleteConfirmModal";
import { useToast } from "../../src/components/Toast";
import { dismissToWithFallback } from "../../src/utils/flow-navigation";
import { AccessRestrictedState } from "../../src/components/AccessRestrictedState";
import { useFeatureAccess } from "../../src/hooks/useFeatureAccess";

export default function MaterialDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const {
    user,
    permissionsLoading,
    isBusinessOwner,
    canViewInventory,
    canEditInventory,
    canDeleteInventory,
  } = useFeatureAccess();
  const inventoryEnabled = canViewInventory;
  const { data: material, isLoading, refetch, isRefetching } = useMaterial(
    id as string,
    inventoryEnabled,
  );
  const [movementPage, setMovementPage] = useState(1);
  const {
    data: movementData,
    isLoading: isLoadingMovements,
  } = useStockMovements(id as string, {
    page: String(movementPage),
    limit: "10",
  }, inventoryEnabled);
  const { mutate: adjustStock, isPending: isAdjusting } = useAdjustStock();
  const deleteMaterial = useDeleteMaterial();

  const [modalType, setModalType] = useState<"IN" | "OUT" | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  if (user && permissionsLoading && !isBusinessOwner) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Material Details" onBack={() => dismissToWithFallback(router, "/inventory", "/(tabs)")} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (user && !canViewInventory) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Material Details" onBack={() => dismissToWithFallback(router, "/inventory", "/(tabs)")} />
        <AccessRestrictedState
          title="Inventory management"
          message="Track materials, stock levels, and low-stock alerts from one place when your role includes inventory access."
          icon="cube-outline"
          actionLabel="Back to Home"
          onActionPress={() => dismissToWithFallback(router, "/inventory", "/(tabs)")}
        />
      </SafeAreaView>
    );
  }

  const handleAdjustStock = (data: any) => {
    adjustStock({
      materialId: id as string,
      data,
    }, {
      onSuccess: () => {
        setModalType(null);
        refetch();
        showToast({ message: "Stock updated.", type: "success" });
      }
    });
  };

  const handleDeleteMaterial = () => {
    deleteMaterial.mutate(id as string, {
      onSuccess: () => {
        setDeleteModalVisible(false);
        showToast({ message: "Material deleted.", type: "success" });
        router.replace("/inventory");
      },
    });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Material Details" onBack={() => dismissToWithFallback(router, "/inventory", "/inventory")} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!material) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Material Details" onBack={() => dismissToWithFallback(router, "/inventory", "/inventory")} />
        <View style={styles.center}>
          <Text>Material not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title={material.name}
        showEdit={canEditInventory}
        showDelete={canDeleteInventory}
        onBack={() => dismissToWithFallback(router, "/inventory", "/inventory")}
        onEdit={canEditInventory ? () => router.push(`/inventory/edit/${id}`) : undefined}
        onDelete={canDeleteInventory ? () => setDeleteModalVisible(true) : undefined}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
        }
      >
        <View style={styles.mainCard}>
          <Text style={styles.stockLabel}>Current Stock</Text>
          <View style={styles.stockRow}>
            <Text style={styles.stockValue}>{material.stock ?? material.quantity}</Text>
            <Text style={styles.unitText}>{material.unit}</Text>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Category</Text>
              <Text style={styles.metaValue}>{material.categoryName || material.category || "uncategorized"}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Reorder Level</Text>
              <Text style={styles.metaValue}>{material.reorderLevel} {material.unit}</Text>
            </View>
          </View>
        </View>

        {canEditInventory ? (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.stockInBtn]}
              onPress={() => setModalType("IN")}
            >
              <Ionicons name="add-circle" size={24} color={Colors.white} />
              <Text style={styles.actionBtnText}>Stock In</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.stockOutBtn]}
              onPress={() => setModalType("OUT")}
            >
              <Ionicons name="remove-circle" size={24} color={Colors.white} />
              <Text style={styles.actionBtnText}>Stock Out</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.historySection}>
          <Text style={styles.sectionTitle}>Stock Movement</Text>

          {isLoadingMovements ? (
            <ActivityIndicator color={Colors.primary} style={{ marginTop: 20 }} />
          ) : movementData?.movements && movementData.movements.length > 0 ? (
            <>
            {movementData.movements.map((move: any) => {
              const movementLabel =
                move.type === "IN" && move.vendor
                  ? `Vendor: ${move.vendor}`
                  : move.reason || `Stock ${move.type === "IN" ? "In" : "Out"}`;

              return (
                <View key={move.id} style={styles.movementItem}>
                <View style={[
                   styles.movementIcon, 
                   move.type === "IN" ? styles.iconIn : styles.iconOut
                ]}>
                  <Ionicons 
                    name={move.type === "IN" ? "trending-up" : "trending-down"} 
                    size={20} 
                    color={move.type === "IN" ? Colors.success : Colors.error} 
                  />
                </View>
                <View style={styles.movementDetails}>
                   <View style={styles.movementHeader}>
                     <Text style={styles.movementAmount}>
                       {move.type === "IN" ? "+" : "-"}{move.quantity} {material.unit}
                     </Text>
                   </View>
                   <Text style={styles.movementType}>
                     {movementLabel}
                   </Text>
                   <Text style={styles.movementDate}>{formatMovementDate(move.date || move.createdAt)}</Text>
                </View>
              </View>
              );
            })}
            {Number(movementData.pagination?.total || 0) >= 10 ? (
              <View style={styles.paginationRow}>
                <TouchableOpacity
                  style={[
                    styles.paginationButton,
                    movementPage <= 1 && styles.paginationButtonDisabled,
                  ]}
                  disabled={movementPage <= 1}
                  onPress={() => setMovementPage((page) => Math.max(1, page - 1))}
                >
                  <Text
                    style={[
                      styles.paginationButtonText,
                      movementPage <= 1 && styles.paginationButtonTextDisabled,
                    ]}
                  >
                    Previous
                  </Text>
                </TouchableOpacity>
                <Text style={styles.paginationText}>
                  Page {movementData.pagination?.page || movementPage}
                </Text>
                <TouchableOpacity
                  style={[
                    styles.paginationButton,
                    movementPage >= Number(movementData.pagination?.totalPages || 1) &&
                      styles.paginationButtonDisabled,
                  ]}
                  disabled={
                    movementPage >= Number(movementData.pagination?.totalPages || 1)
                  }
                  onPress={() => setMovementPage((page) => page + 1)}
                >
                  <Text
                    style={[
                      styles.paginationButtonText,
                      movementPage >= Number(movementData.pagination?.totalPages || 1) &&
                        styles.paginationButtonTextDisabled,
                    ]}
                  >
                    Next
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
            </>
          ) : (
            <View style={styles.emptyHistory}>
              <Ionicons name="swap-horizontal" size={48} color={Colors.textSecondary} opacity={0.2} />
              <Text style={styles.emptyHistoryText}>No stock movement yet.</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {modalType && (
        <StockAdjustModal
          visible={!!modalType}
          onClose={() => setModalType(null)}
          type={modalType}
          material={material}
          onConfirm={handleAdjustStock}
          isSubmitting={isAdjusting}
        />
      )}

      <DeleteConfirmModal
        visible={deleteModalVisible}
        title="Delete material?"
        message="This removes the material from your active inventory. Existing order history and movement logs stay intact."
        onClose={() => setDeleteModalVisible(false)}
        onConfirm={handleDeleteMaterial}
        isDeleting={deleteMaterial.isPending}
      />
    </SafeAreaView>
  );
}

function formatMovementDate(value?: string) {
  if (!value) return "No date recorded";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(/\s(AM|PM)$/i, (match) => match.toLowerCase());
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  mainCard: {
    backgroundColor: Colors.white,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  stockLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  stockRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
    marginBottom: 24,
  },
  stockValue: {
    fontSize: 36,
    fontWeight: Typography.weights.extrabold,
    color: Colors.text,
  },
  unitText: {
    fontSize: 16,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  metaRow: {
    flexDirection: "row",
    width: "100%",
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  metaItem: {
    flex: 1,
    alignItems: "center",
  },
  metaLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  divider: {
    width: 1,
    height: "100%",
    backgroundColor: Colors.border,
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 32,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 100,
  },
  stockInBtn: {
    backgroundColor: Colors.success,
  },
  stockOutBtn: {
    backgroundColor: Colors.error,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
  historySection: {
    gap: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  movementItem: {
    flexDirection: "row",
    gap: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  movementIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  iconIn: {
    backgroundColor: "rgba(16, 185, 129, 0.1)",
  },
  iconOut: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
  },
  movementDetails: {
    flex: 1,
    gap: 2,
  },
  movementHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  movementAmount: {
    fontSize: 16,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  movementType: {
    fontSize: 14,
    color: Colors.text,
  },
  movementDate: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  emptyHistory: {
    alignItems: "center",
    marginTop: 20,
    gap: 12,
  },
  emptyHistoryText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  paginationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    gap: 12,
  },
  paginationButton: {
    minWidth: 96,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  paginationButtonDisabled: {
    borderColor: Colors.border,
    opacity: 0.6,
  },
  paginationButtonText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: Typography.weights.bold,
  },
  paginationButtonTextDisabled: {
    color: Colors.textSecondary,
  },
  paginationText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: Typography.weights.medium,
  },
});
