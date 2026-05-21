import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader } from "../../../src/components/AppHeader";
import { useProducts } from "../../../src/hooks/useInventory";
import { useOrderStore } from "../../../src/stores/order.store";
import { ProductItem } from "../../../src/types/domain.types";
import { Colors } from "../../../src/theme/colors";
import { Typography } from "../../../src/theme/typography";
import {
  goBackWithFallback,
  ORDER_FLOW_ROUTES,
} from "../../../src/utils/flow-navigation";
import { SkeletonList } from "../../../src/components/Skeleton";
import { SearchField } from "../../../src/components/SearchField";
import { useCurrencyStore } from "../../../src/stores/currency.store";
import { useBusiness } from "../../../src/hooks/useBusiness";
import {
  findPriceByCurrency,
  formatLookupCurrency,
  formatLookupMoney,
  formatLookupPrice,
  getFabricKey,
  getFabricsForCurrency,
  getPriceAmount,
  getProductLookupPrices,
} from "../../../src/utils/product-lookup-selection";
import { useToast } from "../../../src/components/Toast";
import { BottomSheetModal } from "../../../src/components/BottomSheetModal";

export default function SelectOrderProductsScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [isActiveFilter, setIsActiveFilter] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(
    null,
  );
  const [selectedPriceCurrency, setSelectedPriceCurrency] = useState<string | null>(null);
  const [selectedFabricKeys, setSelectedFabricKeys] = useState<string[]>([]);
  const {
    products: selectedProducts,
    setProducts,
    currency: documentCurrency,
    setCurrency: setOrderCurrency,
  } = useOrderStore();
  const { currentCurrency, setCurrency: setViewerCurrency } = useCurrencyStore();
  const { data: business } = useBusiness();
  const { showToast } = useToast();
  const trimmedSearchQuery = searchQuery.trim();
  const { data: productsData, isLoading } = useProducts({
    limit: "10",
    page: String(trimmedSearchQuery ? 1 : page),
    isActive: String(isActiveFilter),
    ...(trimmedSearchQuery ? { search: trimmedSearchQuery } : {}),
  }) as { data?: { products?: ProductItem[]; pagination?: { total?: number; globalTotal?: number; hasNextPage?: boolean } }; isLoading: boolean };
  const products = productsData?.products || [];
  const filteredProducts = useMemo(() => {
    if (!trimmedSearchQuery) {
      return products;
    }

    const normalizedQuery = trimmedSearchQuery.toLowerCase();

    return products.filter((product) => {
      const searchableValues = [
        product.name,
        product.description,
        product.typeLabel,
        ...product.prices.map((price) => price.currency),
        ...product.availableColors,
        ...product.availableSizes,
        ...product.fabricTypes.map((fabric) => fabric.name),
      ];

      return searchableValues.some((value) =>
        value?.toLowerCase().includes(normalizedQuery),
      );
    });
  }, [products, trimmedSearchQuery]);
  const totalProducts = trimmedSearchQuery
    ? filteredProducts.length
    : (productsData?.pagination?.total ??
      productsData?.pagination?.globalTotal ??
      products.length);
  const hasNextPage =
    !trimmedSearchQuery &&
    (Boolean(productsData?.pagination?.hasNextPage) || products.length === 10);
  const hasPreviousPage = page > 1;
  const shouldShowPagination = !trimmedSearchQuery && totalProducts >= 10;
  const preferredCurrency =
    documentCurrency || currentCurrency || business?.mainCurrency || "NGN";

  const showErrorToast = (message: string) => {
    showToast({
      message,
      type: "error",
    });
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setPage(1);
  };

  const handleStatusChange = (nextValue: boolean) => {
    setIsActiveFilter(nextValue);
    setPage(1);
  };

  const openProductConfiguration = (product: ProductItem) => {
    const orderedPrices = getProductLookupPrices(product, preferredCurrency);
    const nextCurrency = orderedPrices[0]?.currency || preferredCurrency;
    setSelectedProduct(product);
    setSelectedPriceCurrency(nextCurrency);
    setSelectedFabricKeys([]);
  };

  const toggleSelectedFabric = (fabricKey: string) => {
    setSelectedFabricKeys((current) =>
      current.includes(fabricKey)
        ? current.filter((key) => key !== fabricKey)
        : [...current, fabricKey],
    );
  };

  const addConfiguredProduct = () => {
    if (!selectedProduct || !selectedPriceCurrency) return;

    const hasLockedCurrency = selectedProducts.length > 0;
    if (hasLockedCurrency && selectedPriceCurrency !== preferredCurrency) {
      showErrorToast("You can’t mix currencies in one order. Remove existing items before switching currency.");
      return;
    }

    const selectedPrice = findPriceByCurrency(selectedProduct, selectedPriceCurrency);
    const fallbackAmount = getPriceAmount(selectedPrice);
    const availableFabrics = getFabricsForCurrency(selectedProduct, selectedPriceCurrency);
    const selectedFabrics = availableFabrics.filter((fabric) =>
      selectedFabricKeys.includes(getFabricKey(fabric)),
    );

    if (availableFabrics.length > 0 && selectedFabrics.length === 0) {
      showErrorToast("Select at least one fabric for this product.");
      return;
    }

    const entries = selectedFabrics.length > 0 ? selectedFabrics : [null];
    const nextProducts = [...selectedProducts];

    entries.forEach((fabric) => {
      const selectionKey = fabric
        ? `${selectedProduct.id}:${selectedPriceCurrency}:${getFabricKey(fabric)}`
        : `${selectedProduct.id}:${selectedPriceCurrency}`;
      const amount = Number(fabric?.cost || fallbackAmount || 0);
      const existingProduct = nextProducts.find(
        (item) =>
          (item.productId === selectedProduct.id || item.id === selectedProduct.id) &&
          item.currency === selectedPriceCurrency &&
          item.selectionKey === selectionKey,
      );

      if (existingProduct) {
        existingProduct.quantity += 1;
        return;
      }

      nextProducts.push({
        id: selectionKey,
        productId: selectedProduct.id,
        selectionKey,
        name: fabric ? `${selectedProduct.name} - ${fabric.name}` : selectedProduct.name,
        category: selectedProduct.typeLabel,
        quantity: 1,
        price: amount,
        currency: selectedPriceCurrency,
        fabricName: fabric?.name,
        fabricPrice: fabric ? amount : undefined,
      });
    });

    setProducts(nextProducts);
    setOrderCurrency(selectedPriceCurrency);
    setViewerCurrency(selectedPriceCurrency);
    setSelectedProduct(null);
    setSelectedFabricKeys([]);
    goBackWithFallback(router, ORDER_FLOW_ROUTES.products);
  };

  const renderItem = ({ item }: { item: ProductItem }) => (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => openProductConfiguration(item)}
    >
      <View style={styles.productInfo}>
        {item.imageUrls[0] ? (
          <Image
            source={{ uri: item.imageUrls[0] }}
            style={styles.productImage}
          />
        ) : (
          <View style={styles.productImage}>
            <Ionicons
              name="shirt-outline"
              size={20}
              color={Colors.textSecondary}
            />
          </View>
        )}

        <View style={styles.productMeta}>
          <Text style={styles.productName}>{item.name}</Text>
          <View style={styles.productMetaRow}>
            <Text style={styles.productCategory}>{item.typeLabel}</Text>
            <View
              style={[
                styles.statusBadge,
                item.isActive ? styles.liveBadge : styles.draftBadge,
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  item.isActive ? styles.liveBadgeText : styles.draftBadgeText,
                ]}
              >
                {item.statusLabel}
              </Text>
            </View>
          </View>
          <View style={styles.priceList}>
            {getProductLookupPrices(item, preferredCurrency).map((price) => (
              <Text key={`${item.id}-${price.currency}`} style={styles.productPrice}>
                {formatLookupPrice(price)}
              </Text>
            ))}
          </View>
        </View>
      </View>

      <Ionicons
        name="add-circle-outline"
        size={24}
        color={Colors.textSecondary}
      />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Product Lookup"
        onBack={() => goBackWithFallback(router, ORDER_FLOW_ROUTES.products)}
      />

      <View style={styles.content}>
        <SearchField
          containerStyle={styles.searchContainer}
          placeholder="Search by product name or category"
          value={searchQuery}
          onChangeText={handleSearchChange}
        />

        <View style={styles.filterRow}>
          <View style={styles.filterPillGroup}>
            <TouchableOpacity
              style={[
                styles.filterPill,
                isActiveFilter && styles.filterPillActive,
              ]}
              onPress={() => handleStatusChange(true)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  isActiveFilter && styles.filterPillTextActive,
                ]}
              >
                Live Listing
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.filterPill,
                !isActiveFilter && styles.filterPillActive,
              ]}
              onPress={() => handleStatusChange(false)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  !isActiveFilter && styles.filterPillTextActive,
                ]}
              >
                Draft
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>Existing Products</Text>
          <Text style={styles.sectionCount}>
            {selectedProducts.length} selected
          </Text>
        </View>

        {isLoading ? (
          <SkeletonList count={5} padded={false} />
        ) : (
          <FlatList
            data={filteredProducts}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No products found.</Text>
              </View>
            }
          />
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

        <TouchableOpacity
          style={styles.doneButton}
          onPress={() => goBackWithFallback(router, ORDER_FLOW_ROUTES.products)}
        >
          <Text style={styles.doneButtonText}>Done</Text>
        </TouchableOpacity>
      </View>
      <BottomSheetModal
        visible={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
      >
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>Configure product</Text>
          <Text style={styles.sheetSubtitle}>
            Choose the exact currency and item options to add.
          </Text>
          {selectedProduct ? (
            <>
              <Text style={styles.sheetSectionLabel}>Price</Text>
              {getProductLookupPrices(selectedProduct, preferredCurrency).map((price) => (
                <TouchableOpacity
                  key={`${selectedProduct.id}-${price.currency}`}
                  style={[
                    styles.priceOption,
                    selectedPriceCurrency === price.currency && styles.priceOptionActive,
                  ]}
                  onPress={() => {
                    setSelectedPriceCurrency(price.currency);
                    setSelectedFabricKeys([]);
                  }}
                >
                  <View>
                    <Text style={styles.priceOptionCurrency}>{formatLookupCurrency(price.currency)}</Text>
                    <Text style={styles.priceOptionAmount}>{formatLookupPrice(price)}</Text>
                  </View>
                  <Ionicons
                    name={selectedPriceCurrency === price.currency ? "checkmark-circle" : "ellipse-outline"}
                    size={20}
                    color={selectedPriceCurrency === price.currency ? Colors.primary : Colors.textSecondary}
                  />
                </TouchableOpacity>
              ))}

              {getFabricsForCurrency(selectedProduct, selectedPriceCurrency).length > 0 ? (
                <>
                  <Text style={styles.sheetSectionLabel}>Fabric</Text>
                  {getFabricsForCurrency(selectedProduct, selectedPriceCurrency).map((fabric) => {
                    const fabricKey = getFabricKey(fabric);
                    const selected = selectedFabricKeys.includes(fabricKey);
                    return (
                      <TouchableOpacity
                        key={fabricKey}
                        style={[styles.priceOption, selected && styles.priceOptionActive]}
                        onPress={() => toggleSelectedFabric(fabricKey)}
                      >
                        <View>
                          <Text style={styles.priceOptionCurrency}>{fabric.name}</Text>
                          <Text style={styles.priceOptionAmount}>
                            {formatLookupMoney(fabric.cost, fabric.currency || selectedPriceCurrency)}
                          </Text>
                        </View>
                        <Ionicons
                          name={selected ? "checkbox" : "square-outline"}
                          size={20}
                          color={selected ? Colors.primary : Colors.textSecondary}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </>
              ) : null}

              <TouchableOpacity style={styles.addConfiguredButton} onPress={addConfiguredProduct}>
                <Text style={styles.addConfiguredButtonText}>
                  {getFabricsForCurrency(selectedProduct, selectedPriceCurrency).length > 0 && selectedFabricKeys.length === 0
                    ? "Select fabric to add"
                    : `Add ${selectedFabricKeys.length > 0 ? selectedFabricKeys.length : 1} item${selectedFabricKeys.length === 1 ? "" : "s"}`}
                </Text>
              </TouchableOpacity>
            </>
          ) : null}
        </View>
      </BottomSheetModal>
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
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 56,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: Colors.text,
  },
  filterRow: {
    alignItems: "flex-end",
    marginBottom: 16,
  },
  filterPillGroup: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  filterPill: {
    minWidth: 96,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  filterPillActive: {
    backgroundColor: Colors.white,
  },
  filterPillText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  filterPillTextActive: {
    color: Colors.text,
    fontWeight: Typography.weights.bold,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: Typography.weights.medium,
    color: Colors.text,
  },
  sectionCount: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  listContent: {
    gap: 12,
    paddingBottom: 24,
  },
  productCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  productInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    marginRight: 12,
  },
  productImage: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  productMeta: {
    flex: 1,
  },
  productMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
    flexWrap: "wrap",
  },
  productName: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 4,
  },
  productCategory: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  liveBadge: {
    backgroundColor: "#DCFCE7",
  },
  draftBadge: {
    backgroundColor: "#FEF3C7",
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
  },
  liveBadgeText: {
    color: "#166534",
  },
  draftBadgeText: {
    color: "#B45309",
  },
  priceList: {
    gap: 2,
    marginTop: 4,
  },
  productPrice: {
    fontSize: 12,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  loadingState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  paginationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: "auto",
    marginBottom: 16,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  paginationPill: {
    minWidth: 84,
    height: 36,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  paginationButton: {
    minWidth: 104,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  paginationButtonDisabled: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E5E7EB",
  },
  paginationButtonText: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: Typography.weights.medium,
  },
  paginationButtonTextDisabled: {
    color: Colors.textSecondary,
  },
  paginationText: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: Typography.weights.medium,
  },
  doneButton: {
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  doneButtonText: {
    fontSize: 14,
    color: Colors.white,
    fontWeight: Typography.weights.bold,
  },
  sheetContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
    gap: 12,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  sheetSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  priceOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: Colors.white,
  },
  priceOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: "#F8FAFC",
  },
  sheetSectionLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.bold,
    textTransform: "uppercase",
    marginTop: 6,
  },
  priceOptionCurrency: {
    fontSize: 14,
    fontWeight: Typography.weights.semibold,
    color: Colors.text,
    marginBottom: 2,
  },
  priceOptionAmount: {
    fontSize: 16,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  addConfiguredButton: {
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  addConfiguredButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: Typography.weights.bold,
  },
});
