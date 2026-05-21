import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { Colors } from '../../../src/theme/colors';
import { Typography } from '../../../src/theme/typography';
import { AppHeader } from '../../../src/components/AppHeader';
import { PrimaryButton } from '../../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheetModal } from '../../../src/components/BottomSheetModal';
import { useOrderStore } from '../../../src/stores/order.store';
import { getCustomerRouteParams, goBackWithFallback, ORDER_FLOW_ROUTES } from '../../../src/utils/flow-navigation';
import { formatCurrencyAmount, getCurrencySymbol } from '../../../src/utils/currency';
import { formatNumericInput, normalizeNumericInput, parseNumericInput } from '../../../src/utils/number-input';

function EditProductIcon() {
    return (
        <Svg width="15" height="15" viewBox="0 0 15 15" fill="none">
            <Path
                d="M13.4469 3.8758C13.7994 3.52346 13.9974 3.04555 13.9975 2.54721C13.9975 2.04887 13.7996 1.57091 13.4473 1.21848C13.0949 0.866057 12.617 0.668031 12.1187 0.667969C11.6203 0.667906 11.1424 0.865812 10.79 1.21815L1.89381 10.1163C1.73904 10.2706 1.62459 10.4606 1.56052 10.6696L0.67997 13.5705C0.662743 13.6282 0.661441 13.6894 0.676205 13.7477C0.690968 13.806 0.721245 13.8593 0.763823 13.9018C0.806402 13.9443 0.859693 13.9745 0.918044 13.9892C0.976395 14.0038 1.03763 14.0024 1.09525 13.9851L3.99686 13.1052C4.20562 13.0417 4.39559 12.928 4.55012 12.7739L13.4469 3.8758Z"
                stroke="#78716C"
                strokeWidth="1.33316"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}

export default function ProductsPricingScreen() {
    const router = useRouter();
    const { customer, products: selectedProducts, setProducts, setPricing, shipping: savedShipping, vatRate: savedVatRate, currency } = useOrderStore();
    const [showChargeModal, setShowChargeModal] = useState<string | null>(null); // 'Shipping' or 'VAT'
    const [editingProductId, setEditingProductId] = useState<string | null>(null);
    const [shipping, setShippingLocally] = useState(formatNumericInput(savedShipping.toFixed(2)));
    const [vatRate, setVatRateLocally] = useState(savedVatRate ? savedVatRate.toFixed(2) : '0');
    const [editQuantity, setEditQuantity] = useState('1');
    const [editPrice, setEditPrice] = useState('');
    const currencySymbol = getCurrencySymbol(currency);
    const vatSelection = savedVatRate === 7.5 ? 'standard' : savedVatRate > 0 ? 'custom' : 'none';
    const [vatOption, setVatOption] = useState<'none' | 'standard' | 'custom'>(vatSelection);

    const updateQuantity = (id: string, delta: number) => {
        setProducts(selectedProducts.map(p =>
            p.id === id ? { ...p, quantity: Math.max(1, p.quantity + delta) } : p
        ));
    };

    const removeProduct = (id: string) => {
        setProducts(selectedProducts.filter(p => p.id !== id));
    };

    const calculateSubtotal = () => {
        return selectedProducts.reduce((sum, p) => {
            const price = typeof p.price === 'string' ? parseNumericInput(p.price) || 0 : (p.price || 0);
            return sum + (price * p.quantity);
        }, 0);
    };

    const subtotal = calculateSubtotal();
    const parsedShipping = parseNumericInput(shipping) || 0;
    const parsedVatRate = parseFloat(vatRate) || 0;
    const vatAmount = ((subtotal + parsedShipping) * parsedVatRate) / 100;
    const total = subtotal + parsedShipping + vatAmount;
    const editingProduct = selectedProducts.find((product) => product.id === editingProductId);

    const openEditProduct = (id: string) => {
        const product = selectedProducts.find((item) => item.id === id);
        if (!product) {
            return;
        }

        setEditingProductId(id);
        setEditQuantity(String(product.quantity));
        setEditPrice(
            formatNumericInput(
                String(
                    typeof product.price === 'string' ? parseNumericInput(product.price) || 0 : product.price || 0,
                ),
            ),
        );
    };

    const closeEditProduct = () => {
        setEditingProductId(null);
        setEditQuantity('1');
        setEditPrice('');
    };

    const handleSaveProductEdit = () => {
        if (!editingProductId) {
            return;
        }

        const nextQuantity = Math.max(1, parseInt(editQuantity.replace(/[^0-9]/g, ''), 10) || 1);
        const nextPrice = parseNumericInput(editPrice) || 0;

        setProducts(
            selectedProducts.map((product) =>
                product.id === editingProductId
                    ? { ...product, quantity: nextQuantity, price: nextPrice }
                    : product,
            ),
        );
        closeEditProduct();
    };

    const handleVatOptionChange = (nextValue: 'none' | 'standard' | 'custom') => {
        setVatOption(nextValue);

        if (nextValue === 'none') {
            setVatRateLocally('0');
            return;
        }

        if (nextValue === 'standard') {
            setVatRateLocally('7.5');
            return;
        }

        if (vatRate === '0' || vatRate === '0.00') {
            setVatRateLocally('');
        }
    };

    const handleContinue = () => {
        setPricing(subtotal, parsedShipping, vatAmount, parsedVatRate, total);
        router.push({
            pathname: ORDER_FLOW_ROUTES.materials,
            params: getCustomerRouteParams(customer),
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader
                title="Products & Pricing"
                onBack={() => goBackWithFallback(router, ORDER_FLOW_ROUTES.entry)}
            />

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Products ({selectedProducts.length} Product • {formatCurrencyAmount(subtotal, currency)})</Text>
                </View>

                {selectedProducts.length > 0 ? (
                    selectedProducts.map(product => (
                        <View key={product.id} style={styles.productCard}>
                            <View style={styles.productInfo}>
                                <View style={styles.productAvatar}>
                                    <Ionicons name="shirt-outline" size={20} color={Colors.textSecondary} />
                                </View>
                                <View style={styles.productDetails}>
                                    <Text style={styles.productName}>{product.name}</Text>
                                    <Text style={styles.productCategory}>{product.category}</Text>
                                </View>
                                <View style={styles.productActionRow}>
                                    <TouchableOpacity style={styles.productActionButton} onPress={() => openEditProduct(product.id)}>
                                        <EditProductIcon />
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.productActionButton} onPress={() => removeProduct(product.id)}>
                                        <Ionicons name="trash-outline" size={20} color="#EF4444" />
                                    </TouchableOpacity>
                                </View>
                            </View>
                            <View style={styles.productControls}>
                                <View style={styles.quantityContainer}>
                                    <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQuantity(product.id, -1)}>
                                        <Ionicons name="remove" size={16} color={Colors.text} />
                                    </TouchableOpacity>
                                    <Text style={styles.qtyText}>{product.quantity}</Text>
                                    <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQuantity(product.id, 1)}>
                                        <Ionicons name="add" size={16} color={Colors.text} />
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.productPrice}>
                                    {formatCurrencyAmount(
                                        (typeof product.price === 'string' ? parseFloat(product.price.replace(/,/g, '')) : (product.price || 0)) * product.quantity,
                                        currency,
                                    )}
                                </Text>
                            </View>
                        </View>
                    ))
                ) : (
                    <TouchableOpacity style={styles.emptyProductBtn} onPress={() => router.push(ORDER_FLOW_ROUTES.productLookup)}>
                        <Ionicons name="add" size={20} color={Colors.primary} />
                        <Text style={styles.emptyProductText}>Add Product</Text>
                    </TouchableOpacity>
                )}

                {selectedProducts.length > 0 ? (
                    <TouchableOpacity style={styles.addProductBtn} onPress={() => router.push(ORDER_FLOW_ROUTES.productLookup)}>
                        <Ionicons name="add" size={20} color={Colors.primary} />
                        <Text style={styles.addProductText}>Add Product</Text>
                    </TouchableOpacity>
                ) : null}

                <View style={[styles.summaryRow, styles.subtotalRow]}>
                    <Text style={styles.summaryLabel}>Subtotal</Text>
                    <Text style={styles.subtotalValue}>{formatCurrencyAmount(subtotal, currency)}</Text>
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Additional Charges</Text>
                </View>

                <TouchableOpacity style={styles.chargeRow} onPress={() => setShowChargeModal('Shipping')}>
                    <View>
                        <Text style={styles.chargeLabel}>Shipping & Handling</Text>
                        <Text style={styles.chargeValue}>{formatCurrencyAmount(parsedShipping, currency)}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>

                <TouchableOpacity style={styles.chargeRow} onPress={() => setShowChargeModal('VAT')}>
                    <View>
                        <Text style={styles.chargeLabel}>VAT ({parsedVatRate || 0}%)</Text>
                        <Text style={styles.chargeValue}>{formatCurrencyAmount(vatAmount, currency)}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>

                <View style={styles.totalBox}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalValue}>{formatCurrencyAmount(total, currency)}</Text>
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <PrimaryButton
                    title="Continue to Materials"
                    onPress={handleContinue}
                    disabled={selectedProducts.length === 0}
                />
            </View>

            {/* Charge Modal */}
            <BottomSheetModal visible={showChargeModal !== null} onClose={() => setShowChargeModal(null)}>
                <View style={styles.chargeModalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>{showChargeModal}</Text>
                        <TouchableOpacity onPress={() => setShowChargeModal(null)}>
                            <Ionicons name="close" size={24} color={Colors.text} />
                        </TouchableOpacity>
                    </View>
                    {showChargeModal === 'Shipping' ? (
                        <TextInput
                            style={styles.chargeInput}
                            keyboardType="numeric"
                            placeholder={`${currencySymbol}0.00`}
                            value={shipping}
                            onFocus={() => {
                                if (shipping === '0.00' || shipping === '0') {
                                    setShippingLocally('');
                                }
                            }}
                            onChangeText={(val) => setShippingLocally(formatNumericInput(val))}
                        />
                    ) : null}
                    {showChargeModal === 'VAT' ? (
                        <>
                            <View style={styles.vatOptionGroup}>
                                <TouchableOpacity style={styles.vatOptionRow} onPress={() => handleVatOptionChange('none')}>
                                    <View style={styles.vatOptionInfo}>
                                        <Ionicons name={vatOption === 'none' ? 'radio-button-on' : 'radio-button-off'} size={20} color={vatOption === 'none' ? Colors.primary : Colors.textSecondary} />
                                        <Text style={styles.vatOptionText}>None</Text>
                                    </View>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.vatOptionRow} onPress={() => handleVatOptionChange('standard')}>
                                    <View style={styles.vatOptionInfo}>
                                        <Ionicons name={vatOption === 'standard' ? 'radio-button-on' : 'radio-button-off'} size={20} color={vatOption === 'standard' ? Colors.primary : Colors.textSecondary} />
                                        <Text style={styles.vatOptionText}>7.5%</Text>
                                    </View>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.vatOptionRow} onPress={() => handleVatOptionChange('custom')}>
                                    <View style={styles.vatOptionInfo}>
                                        <Ionicons name={vatOption === 'custom' ? 'radio-button-on' : 'radio-button-off'} size={20} color={vatOption === 'custom' ? Colors.primary : Colors.textSecondary} />
                                        <Text style={styles.vatOptionText}>Custom</Text>
                                    </View>
                                </TouchableOpacity>
                            </View>
                            {vatOption === 'custom' ? (
                                <TextInput
                                    style={styles.chargeInput}
                                    keyboardType="numeric"
                                    placeholder="Enter custom VAT rate"
                                    value={vatRate}
                                onFocus={() => {
                                    if (vatRate === '0.00' || vatRate === '0') {
                                        setVatRateLocally('');
                                    }
                                }}
                                onChangeText={(val) => setVatRateLocally(normalizeNumericInput(val))}
                                />
                            ) : null}
                            <Text style={styles.chargeHelperText}>
                                VAT amount is calculated from subtotal plus shipping.
                            </Text>
                        </>
                    ) : null}
                    <PrimaryButton title="Add" onPress={() => setShowChargeModal(null)} />
                </View>
            </BottomSheetModal>

            <BottomSheetModal visible={editingProductId !== null} onClose={closeEditProduct}>
                <View style={styles.chargeModalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Edit Product</Text>
                        <TouchableOpacity onPress={closeEditProduct}>
                            <Ionicons name="close" size={24} color={Colors.text} />
                        </TouchableOpacity>
                    </View>
                    {editingProduct ? (
                        <>
                            <Text style={styles.editProductName}>{editingProduct.name}</Text>
                            <Text style={styles.editSectionLabel}>Quantity</Text>
                            <TextInput
                                style={styles.chargeInput}
                                keyboardType="numeric"
                                value={editQuantity}
                                onChangeText={(value) => setEditQuantity(value.replace(/[^0-9]/g, ''))}
                                placeholder="1"
                            />
                            <Text style={styles.editSectionLabel}>Unit Price</Text>
                            <TextInput
                                style={styles.chargeInput}
                                keyboardType="numeric"
                                value={editPrice}
                                onChangeText={(value) => setEditPrice(formatNumericInput(value))}
                                placeholder={`${currencySymbol}0.00`}
                            />
                            <PrimaryButton title="Update Product" onPress={handleSaveProductEdit} />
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
    sectionHeader: {
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        textTransform: 'uppercase',
    },
    emptyProductBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 52,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: Colors.primary,
        borderRadius: 12,
        marginBottom: 24,
    },
    emptyProductText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    productCard: {
        padding: 16,
        backgroundColor: Colors.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 12,
    },
    productInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
    },
    productAvatar: {
        width: 40,
        height: 40,
        borderRadius: 8,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    productAvatarImage: {
        width: '100%',
        height: '100%',
    },
    productDetails: {
        flex: 1,
    },
    productActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    productActionButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    productName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    productCategory: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    productControls: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    quantityContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 4,
    },
    qtyBtn: {
        width: 28,
        height: 28,
        alignItems: 'center',
        justifyContent: 'center',
    },
    qtyText: {
        paddingHorizontal: 12,
        fontSize: 14,
        fontWeight: Typography.weights.bold,
    },
    productPrice: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    addProductBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 12,
        marginBottom: 24,
    },
    addProductText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
    },
    subtotalRow: {
        borderTopWidth: 1,
        borderTopColor: Colors.border,
        marginBottom: 16,
    },
    summaryLabel: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    subtotalValue: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: '#0284C7',
    },
    chargeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        backgroundColor: Colors.white,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: Colors.border,
        marginBottom: 12,
    },
    chargeLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    chargeValue: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    totalBox: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        marginTop: 8,
        marginBottom: 40,
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
    },
    totalValue: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: '#BA8E23',
    },
    footer: {
        padding: 24,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
    },
    chargeModalContent: {
        backgroundColor: Colors.white,
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    chargeInput: {
        height: 56,
        borderWidth: 1.5,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        marginBottom: 20,
        backgroundColor: Colors.white,
    },
    chargeHelperText: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 16,
    },
    vatOptionGroup: {
        gap: 10,
        marginTop: -8,
        marginBottom: 16,
    },
    vatOptionRow: {
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: Colors.white,
    },
    vatOptionInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    vatOptionText: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    editProductName: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 16,
    },
    editSectionLabel: {
        fontSize: 13,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
        marginBottom: 8,
    },
});
