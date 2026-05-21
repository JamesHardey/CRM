import React, { useState } from 'react';
import { Image, View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../../../src/theme/colors';
import { Typography } from '../../../src/theme/typography';
import { AppHeader } from '../../../src/components/AppHeader';
import { BottomSheetModal } from '../../../src/components/BottomSheetModal';
import { PrimaryButton } from '../../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useOrderStore } from '../../../src/stores/order.store';
import { useCreateOrder } from '../../../src/hooks/useOrders';
import { useToast } from '../../../src/components/Toast';
import { getPaymentStatusLabel } from '../../../src/utils/payment-normalizers';
import { getStringParam, goBackWithFallback, ORDER_FLOW_ROUTES } from '../../../src/utils/flow-navigation';
import { formatCurrencyAmount } from '../../../src/utils/currency';
import { CustomerItem } from '../../../src/types/customer.types';
import { getEmojiImageUri } from '../../../src/utils/emoji';
import { useSubscriptionStore } from '../../../src/stores/subscription.store';

export default function ReviewOrderScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { showToast } = useToast();
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);
    const store = useOrderStore();
    const createMutation = useCreateOrder();
    const currency = store.currency || 'NGN';
    const partyEmojiUri = getEmojiImageUri('🎉');
    const isPaying = useSubscriptionStore((state) => state.isPaying);
    const fallbackCustomer: CustomerItem | null = (() => {
        const customerId = getStringParam(params.customerId);
        const customerName = getStringParam(params.customerName);

        if (!customerId && !customerName) {
            return null;
        }

        return {
            id: customerId || '',
            name: customerName || '',
            email: getStringParam(params.customerEmail) || '',
            phone: getStringParam(params.customerPhone) || '',
            address: getStringParam(params.customerAddress) || '',
            gender: getStringParam(params.customerGender) || '',
            status: 'new',
            statusLabel: (getStringParam(params.customerStatus) as CustomerItem['statusLabel']) || 'New',
            orderCount: 0,
            totalSpent: 0,
            totalSpentByCurrency: {},
            orders: [],
            measurements: [],
        };
    })();
    const activeCustomer = store.customer || fallbackCustomer;
    const shouldShowCustomerEmailSent =
        isPaying && Boolean(activeCustomer?.email?.trim());

    const orderData = {
        customer: { name: activeCustomer?.name || 'Unknown', email: activeCustomer?.email || 'N/A', phone: activeCustomer?.phone || 'N/A' },
        measurements: Object.entries(store.measurements || {}),
        products: store.products.map(p => ({
            name: p.name,
            qty: p.quantity,
            price: typeof p.price === 'string' ? parseFloat(p.price.replace(/,/g, '')) : (p.price || 0)
        })),
        materials: store.materials,
        charges: { 
                subtotal: store.subtotal, 
                shipping: store.shipping, 
                vat: store.vat,
                vatRate: store.vatRate,
                total: store.total 
        },
        timeline: { 
            orderDate: store.orderDate ? new Date(store.orderDate).toLocaleDateString() : 'N/A', 
            deliveryDate: store.deliveryDate ? new Date(store.deliveryDate).toLocaleDateString() : 'N/A', 
            pos: store.pos?.name || 'Unknown', 
            paymentStatus: getPaymentStatusLabel(store.paymentStatus),
        }
    };

    const handleCreateOrder = async () => {
        try {
            if (!activeCustomer) {
                showToast({ message: 'Select a customer before creating this order.', type: 'error' });
                return;
            }

            if (!store.products.length) {
                showToast({ message: 'Add at least one product before creating this order.', type: 'error' });
                return;
            }

            const response: any = await createMutation.mutateAsync({
                customer: activeCustomer?.id
                    ? { id: activeCustomer.id }
                    : {
                        name: activeCustomer?.name,
                        email: activeCustomer?.email || undefined,
                        phone: activeCustomer?.phone || undefined,
                        address: activeCustomer?.address || undefined,
                        gender: activeCustomer?.gender || undefined,
                    },
                items: store.products.map(p => ({
                    productId: p.productId || p.id,
                    name: p.name,
                    quantity: p.quantity,
                    unitPrice: typeof p.price === 'string' ? Number(p.price.replace(/,/g, '')) : p.price,
                    fabricName: p.fabricName,
                    fabricPrice: p.fabricPrice,
                })),
                materials: store.materials.map((material) => ({
                    materialId: material.materialId,
                    quantityUsed: material.quantityUsed,
                })),
                totalAmount: store.total,
                shippingCost: store.shipping,
                vatOrTax: store.vat,
                taxRate: store.vatRate,
                orderDate:
                    store.orderDate instanceof Date
                        ? store.orderDate.toISOString()
                        : store.orderDate,
                deliveryDate:
                    store.deliveryDate instanceof Date
                        ? store.deliveryDate.toISOString()
                        : store.deliveryDate,
                orderSource: store.pos?.id,
                orderSourceCustom: store.orderSourceCustom || undefined,
                advancePayment: store.paymentStatus === 'no_payment' ? 0 : store.partialAmount,
                currency,
                measurements: store.selectedMeasurementId
                    ? { id: store.selectedMeasurementId, ...store.measurements }
                    : store.measurements,
                unit: store.measurementUnit,
            });
            const payload = response?.data || response;
            const createdOrder =
                payload?.order ||
                payload?.data?.order ||
                response?.order ||
                response?.data?.order ||
                response?.data?.data?.order;
            setCreatedOrderId(createdOrder?.id || payload?.id || null);
            setShowSuccessModal(true);
        } catch (error) {
            const message = error instanceof Error
                ? error.message
                : 'Failed to create order. Please try again.';
            showToast({ message, type: 'error' });
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Review Order" onBack={() => goBackWithFallback(router, ORDER_FLOW_ROUTES.timeline)} />

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Customer</Text>
                    <View style={styles.customerCard}>
                        <View style={styles.avatar}>
                            <Ionicons name="person" size={24} color="#0D96D4" />
                        </View>
                        <View>
                            <Text style={styles.customerName}>{orderData.customer.name}</Text>
                            <Text style={styles.customerSub}>{orderData.customer.phone} • {orderData.customer.email}</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Products Breakdown</Text>
                    {orderData.products.map((p, i) => (
                        <View key={i} style={styles.productRow}>
                            <View>
                                <Text style={styles.productName}>{p.name}</Text>
                                <Text style={styles.productSub}>{p.qty} item x {formatCurrencyAmount(p.price, currency)}</Text>
                            </View>
                            <Text style={styles.productAmount}>{formatCurrencyAmount(p.price, currency)}</Text>
                        </View>
                    ))}

                    <View style={styles.divider} />

                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Subtotal</Text>
                        <Text style={styles.summaryValue}>{formatCurrencyAmount(orderData.charges.subtotal, currency)}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Shipping & Handling</Text>
                        <Text style={styles.summaryValue}>+ {formatCurrencyAmount(orderData.charges.shipping, currency)}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>VAT / Tax ({orderData.charges.vatRate || 0}%)</Text>
                        <Text style={styles.summaryValue}>+ {formatCurrencyAmount(orderData.charges.vat, currency)}</Text>
                    </View>
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Total</Text>
                        <Text style={styles.totalValue}>{formatCurrencyAmount(orderData.charges.total, currency)}</Text>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Inventory Materials</Text>
                    {orderData.materials.length > 0 ? (
                        orderData.materials.map((material) => (
                            <View key={material.materialId} style={styles.materialRow}>
                                <View>
                                    <Text style={styles.productName}>{material.name}</Text>
                                    <Text style={styles.productSub}>Available: {material.stock} {material.unit}</Text>
                                </View>
                                <Text style={styles.productAmount}>
                                    {material.quantityUsed} {material.unit}
                                </Text>
                            </View>
                        ))
                    ) : (
                        <Text style={styles.summaryLabel}>No inventory materials attached.</Text>
                    )}
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Measurements</Text>
                    {orderData.measurements.length > 0 ? (
                        <View style={styles.timelineGrid}>
                            {orderData.measurements.map(([key, value]) => (
                                <View key={key} style={styles.timelineItem}>
                                    <Text style={styles.timelineLabel}>{key}</Text>
                                    <Text style={styles.timelineValue}>{String(value)}</Text>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <Text style={styles.summaryLabel}>No measurements attached.</Text>
                    )}
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Timeline & Payment Overview</Text>
                    <View style={styles.timelineGrid}>
                        <View style={styles.timelineItem}>
                            <Text style={styles.timelineLabel}>Order Date</Text>
                            <Text style={styles.timelineValue}>{orderData.timeline.orderDate}</Text>
                        </View>
                        <View style={styles.timelineItem}>
                            <Text style={styles.timelineLabel}>Delivery Date</Text>
                            <Text style={styles.timelineValue}>{orderData.timeline.deliveryDate}</Text>
                        </View>
                        <View style={styles.timelineItem}>
                            <Text style={styles.timelineLabel}>Point of Sale</Text>
                            <Text style={styles.timelineValue}>{orderData.timeline.pos}</Text>
                        </View>
                        <View style={styles.timelineItem}>
                            <Text style={styles.timelineLabel}>Payment Status</Text>
                            <Text style={[styles.timelineStatus, { color: '#EA580C' }]}>{orderData.timeline.paymentStatus}</Text>
                        </View>
                    </View>
                </View>
                <View style={{ height: 40 }} />
            </ScrollView>

            <View style={styles.footer}>
                <PrimaryButton
                    title={createMutation.isPending ? "Creating..." : "Create Order"}
                    onPress={handleCreateOrder}
                    disabled={createMutation.isPending}
                    loading={createMutation.isPending}
                />
            </View>

            {/* Success Modal */}
            <BottomSheetModal visible={showSuccessModal} onClose={() => setShowSuccessModal(false)}>
                <View style={styles.successCard}>
                        <View style={styles.successIconBox}>
                            <Ionicons name="checkmark-sharp" size={40} color="#16A34A" />
                        </View>
                        <View style={styles.successTitleRow}>
                            <Text style={styles.successTitle}>Order Created successfully!</Text>
                            {partyEmojiUri ? (
                                <Image source={{ uri: partyEmojiUri }} style={styles.successEmoji} />
                            ) : null}
                        </View>
                        {shouldShowCustomerEmailSent ? (
                            <Text style={styles.successSubtitle}>
                                {`Order confirmation sent to ${activeCustomer?.email?.trim()}.`}
                            </Text>
                        ) : null}
                        <TouchableOpacity
                            style={styles.backBtn}
                            onPress={() => {
                                setShowSuccessModal(false);
                                store.reset();
                                router.replace(createdOrderId ? `/orders/${createdOrderId}` : '/(tabs)/orders');
                            }}
                        >
                            <Text style={styles.backBtnText}>View order details</Text>
                        </TouchableOpacity>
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
    section: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        textTransform: 'uppercase',
        marginBottom: 16,
    },
    customerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 16,
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#F1FAFE',
        alignItems: 'center',
        justifyContent: 'center',
    },
    customerName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    customerSub: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    productRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    productName: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
        marginBottom: 4,
    },
    productSub: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    productAmount: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    materialRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
        padding: 14,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.white,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: 16,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    summaryLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    summaryValue: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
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
    timelineGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
        justifyContent: 'space-between',
    },
    timelineItem: {
        width: '45%',
    },
    timelineLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    timelineValue: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    timelineStatus: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
    },
    footer: {
        padding: 24,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    successCard: {
        backgroundColor: Colors.white,
        borderRadius: 24,
        paddingHorizontal: 24,
        paddingBottom: 24,
        alignItems: 'center',
    },
    successIconBox: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#F0FDF4',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    successTitle: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        textAlign: 'center',
    },
    successSubtitle: {
        marginTop: 8,
        marginBottom: 24,
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
    },
    successTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        marginBottom: 0,
    },
    successEmoji: {
        width: 18,
        height: 18,
    },
    backBtn: {
        width: '100%',
        height: 52,
        backgroundColor: '#0284C7',
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    backBtnText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.white,
    }
});
