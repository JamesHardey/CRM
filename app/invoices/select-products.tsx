import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { Ionicons } from '@expo/vector-icons';
import { useProducts } from '../../src/hooks/useInventory';
import { useInvoiceStore } from '../../src/stores/invoice.store';
import { ProductItem } from '../../src/types/domain.types';
import { goBackWithFallback, INVOICE_FLOW_ROUTES } from '../../src/utils/flow-navigation';
import { SkeletonList } from '../../src/components/Skeleton';
import { SearchField } from '../../src/components/SearchField';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { useBusiness } from '../../src/hooks/useBusiness';
import { findPriceByCurrency, formatLookupCurrency, formatLookupMoney, formatLookupPrice, getFabricKey, getFabricsForCurrency, getPriceAmount, getProductLookupPrices } from '../../src/utils/product-lookup-selection';
import { useToast } from '../../src/components/Toast';
import { BottomSheetModal } from '../../src/components/BottomSheetModal';

export default function SelectProductsScreen() {
    const router = useRouter();
    const { addItem, setCurrency, currency: documentCurrency, items, order } = useInvoiceStore();
    const { currentCurrency, setCurrency: setViewerCurrency } = useCurrencyStore();
    const { data: business } = useBusiness();
    const { showToast } = useToast();
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
    const [selectedPriceCurrency, setSelectedPriceCurrency] = useState<string | null>(null);
    const [selectedFabricKeys, setSelectedFabricKeys] = useState<string[]>([]);
    const trimmedSearchQuery = searchQuery.trim();
    const { data: productsData, isLoading } = useProducts({
        limit: '10',
        page: String(trimmedSearchQuery ? 1 : page),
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

            return searchableValues.some((value) => value?.toLowerCase().includes(normalizedQuery));
        });
    }, [products, trimmedSearchQuery]);
    const totalProducts = trimmedSearchQuery
        ? filteredProducts.length
        : (productsData?.pagination?.total ?? productsData?.pagination?.globalTotal ?? products.length);
    const hasNextPage = !trimmedSearchQuery && (Boolean(productsData?.pagination?.hasNextPage) || products.length === 10);
    const hasPreviousPage = page > 1;
    const shouldShowPagination = !trimmedSearchQuery && totalProducts >= 10;
    const preferredCurrency =
        documentCurrency || currentCurrency || business?.mainCurrency || 'NGN';

    const showErrorToast = (message: string) => {
        showToast({
            message,
            type: 'error',
        });
    };

    const handleSearchChange = (value: string) => {
        setSearchQuery(value);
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

        const hasLockedCurrency = Boolean(order) || items.length > 0;
        if (hasLockedCurrency && selectedPriceCurrency !== preferredCurrency) {
            showErrorToast('You can’t mix currencies in one invoice. Remove existing items before switching currency.');
            return;
        }

        const selectedPrice = findPriceByCurrency(selectedProduct, selectedPriceCurrency);
        const fallbackAmount = getPriceAmount(selectedPrice);
        const availableFabrics = getFabricsForCurrency(selectedProduct, selectedPriceCurrency);
        const selectedFabrics = availableFabrics.filter((fabric) => selectedFabricKeys.includes(getFabricKey(fabric)));

        if (availableFabrics.length > 0 && selectedFabrics.length === 0) {
            showErrorToast('Select at least one fabric for this product.');
            return;
        }

        const entries = selectedFabrics.length > 0 ? selectedFabrics : [null];

        entries.forEach((fabric) => {
            const selectionKey = fabric
                ? `${selectedProduct.id}:${selectedPriceCurrency}:${getFabricKey(fabric)}`
                : `${selectedProduct.id}:${selectedPriceCurrency}`;
            const amount = Number(fabric?.cost || fallbackAmount || 0);

            addItem({
                productId: selectedProduct.id,
                selectionKey,
                name: fabric ? `${selectedProduct.name} - ${fabric.name}` : selectedProduct.name,
                desc: selectedProduct.description || selectedProduct.typeLabel,
                qty: 1,
                amount,
                currency: selectedPriceCurrency,
                fabricName: fabric?.name,
                fabricPrice: fabric ? amount : undefined,
            });
        });

        setCurrency(selectedPriceCurrency || 'NGN');
        setViewerCurrency(selectedPriceCurrency || 'NGN');
        setSelectedProduct(null);
        setSelectedFabricKeys([]);
        goBackWithFallback(router, INVOICE_FLOW_ROUTES.products);
    };

    const renderItem = ({ item }: { item: ProductItem }) => (
        <TouchableOpacity
            style={styles.productCard}
            onPress={() => openProductConfiguration(item)}
        >
            {item.imageUrls[0] ? (
                <Image source={{ uri: item.imageUrls[0] }} style={styles.productImg} />
            ) : (
                <View style={styles.productImg}>
                    <Ionicons name="image-outline" size={22} color={Colors.textSecondary} />
                </View>
            )}
            <View style={styles.productInfo}>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.productCategory}>{item.typeLabel}</Text>
                <View style={styles.priceList}>
                    {getProductLookupPrices(item, preferredCurrency).map((price) => (
                        <Text key={`${item.id}-${price.currency}`} style={styles.productPrice}>
                            {formatLookupPrice(price)}
                        </Text>
                    ))}
                </View>
            </View>
            <TouchableOpacity style={styles.checkBtn}>
                <Ionicons name="add-circle" size={24} color={Colors.primary} />
            </TouchableOpacity>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Product Lookup" onBack={() => goBackWithFallback(router, INVOICE_FLOW_ROUTES.products)} />

            <View style={styles.content}>
                <SearchField
                    containerStyle={styles.searchContainer}
                    placeholder="Find existing product"
                    value={searchQuery}
                    onChangeText={handleSearchChange}
                />

                <Text style={styles.sectionTitle}>Existing Products ({products.length})</Text>

                {isLoading ? (
                    <SkeletonList count={5} padded={false} />
                ) : (
                    <FlatList
                        data={filteredProducts}
                        renderItem={renderItem}
                        keyExtractor={item => item.id}
                        contentContainerStyle={styles.listContent}
                        ListEmptyComponent={
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyText}>No products found.</Text>
                            </View>
                        }
                    />
                )}

                {shouldShowPagination && (
                    <View style={styles.paginationRow}>
                        <TouchableOpacity
                            style={[styles.paginationButton, !hasPreviousPage && styles.paginationButtonDisabled]}
                            onPress={() => setPage((current) => Math.max(1, current - 1))}
                            disabled={!hasPreviousPage}
                        >
                            <Text style={[styles.paginationButtonText, !hasPreviousPage && styles.paginationButtonTextDisabled]}>
                                Previous
                            </Text>
                        </TouchableOpacity>
                        <Text style={styles.paginationText}>Page {page}</Text>
                        <TouchableOpacity
                            style={[styles.paginationButton, !hasNextPage && styles.paginationButtonDisabled]}
                            onPress={() => setPage((current) => current + 1)}
                            disabled={!hasNextPage}
                        >
                            <Text style={[styles.paginationButtonText, !hasNextPage && styles.paginationButtonTextDisabled]}>
                                Next
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                <TouchableOpacity style={styles.doneBtn} onPress={() => goBackWithFallback(router, INVOICE_FLOW_ROUTES.products)}>
                    <Text style={styles.doneText}>Done</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.fab} onPress={() => router.push('/shop/add-product')}>
                    <Ionicons name="add" size={32} color={Colors.white} />
                </TouchableOpacity>
            </View>

            <BottomSheetModal visible={Boolean(selectedProduct)} onClose={() => setSelectedProduct(null)}>
                <View style={styles.sheetContent}>
                    <Text style={styles.sheetTitle}>Configure product</Text>
                    <Text style={styles.sheetSubtitle}>Choose the exact currency and item options to add.</Text>
                    {selectedProduct ? (
                        <>
                            <Text style={styles.sheetSectionLabel}>Price</Text>
                            {getProductLookupPrices(selectedProduct, preferredCurrency).map((price) => (
                                <TouchableOpacity
                                    key={`${selectedProduct.id}-${price.currency}`}
                                    style={[styles.priceOption, selectedPriceCurrency === price.currency && styles.priceOptionActive]}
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
                                        name={selectedPriceCurrency === price.currency ? 'checkmark-circle' : 'ellipse-outline'}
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
                                                    <Text style={styles.priceOptionAmount}>{formatLookupMoney(fabric.cost, fabric.currency || selectedPriceCurrency)}</Text>
                                                </View>
                                                <Ionicons
                                                    name={selected ? 'checkbox' : 'square-outline'}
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
                                        ? 'Select fabric to add'
                                        : `Add ${selectedFabricKeys.length > 0 ? selectedFabricKeys.length : 1} item${selectedFabricKeys.length === 1 ? '' : 's'}`}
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
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
        marginBottom: 16,
    },
    listContent: {
        gap: 16,
        paddingBottom: 100,
    },
    loadingState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyState: {
        paddingVertical: 40,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    productCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: Colors.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    productImg: {
        width: 60,
        height: 60,
        borderRadius: 8,
        backgroundColor: '#FFFFFF',
    },
    productInfo: {
        flex: 1,
        marginLeft: 12,
    },
    productName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 2,
    },
    productCategory: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 4,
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
    checkBtn: {
        padding: 8,
    },
    paginationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginTop: 16,
        marginBottom: 90,
    },
    paginationButton: {
        minWidth: 90,
        height: 40,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.white,
        alignItems: 'center',
        justifyContent: 'center',
    },
    paginationButtonDisabled: {
        backgroundColor: '#FFFFFF',
        borderColor: '#E5E7EB',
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
        color: Colors.textSecondary,
        fontWeight: Typography.weights.medium,
    },
    doneBtn: {
        backgroundColor: Colors.primary,
        height: 52,
        borderRadius: 26,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'absolute',
        bottom: 24,
        left: 24,
        right: 24,
    },
    doneText: {
        fontSize: 14,
        color: Colors.white,
        fontWeight: Typography.weights.bold,
    },
    fab: {
        position: 'absolute',
        bottom: 90,
        right: 24,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 4,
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
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 16,
        backgroundColor: Colors.white,
    },
    priceOptionActive: {
        borderColor: Colors.primary,
        backgroundColor: '#F8FAFC',
    },
    sheetSectionLabel: {
        fontSize: 11,
        color: Colors.textSecondary,
        fontWeight: Typography.weights.bold,
        textTransform: 'uppercase',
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
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
    },
    addConfiguredButtonText: {
        color: Colors.white,
        fontSize: 14,
        fontWeight: Typography.weights.bold,
    },
});
