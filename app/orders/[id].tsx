import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, TextInput, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { AppHeader } from '../../src/components/AppHeader';
import { BottomSheetModal } from '../../src/components/BottomSheetModal';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { useToast } from '../../src/components/Toast';
import { useCreatePayment, usePayments } from '../../src/hooks/usePayments';
import { useDeleteOrder, useOrder, useUpdateOrder } from '../../src/hooks/useOrders';
import { PaymentStatusValue } from '../../src/types/payment.types';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { dismissToWithFallback, goBackWithFallback } from '../../src/utils/flow-navigation';
import { getCurrencySymbol } from '../../src/utils/currency';
import { DeleteConfirmModal } from '../../src/components/DeleteConfirmModal';
import { SkeletonDetail } from '../../src/components/Skeleton';
import { useSubscriptionStore } from '../../src/stores/subscription.store';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://toolapi.cuttoshape.com/api';
const FE_BASE_URL = 'https://tool.cuttoshape.com';

const ORDER_STATUS_OPTIONS = [
    { value: 'pending', label: 'Pending' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' },
] as const;

const FLOW_ORDER = ['pending', 'in_progress', 'completed', 'delivered'];

export default function OrderDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { showToast } = useToast();
    const [isProgressModalVisible, setProgressModalVisible] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState<string>('');
    const [isPaymentModalVisible, setPaymentModalVisible] = useState(false);
    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentStatus, setPaymentStatus] = useState<PaymentStatusValue>('partially_paid');
    const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);
    const isPaying = useSubscriptionStore((state) => state.isPaying);

    const { data: responseData, isLoading } = useOrder(id as string);
    const { data: paymentsData, isLoading: isPaymentsLoading } = usePayments();
    const updateMutation = useUpdateOrder();
    const deleteMutation = useDeleteOrder();
    const createPaymentMutation = useCreatePayment();

    const rawOrder = responseData?.order;
    const shouldShowCustomerEmailSent =
        isPaying && Boolean(rawOrder?.customer?.email?.trim?.());

    useEffect(() => {
        if (rawOrder) {
            setSelectedStatus(rawOrder.status);
        }
    }, [rawOrder]);

    const orderPayments = useMemo(
        () => (paymentsData?.payments || []).filter((payment: any) => payment.orderId === rawOrder?.id),
        [paymentsData?.payments, rawOrder?.id]
    );

    const amountPaid = rawOrder?.amountPaid || orderPayments.reduce(
        (sum: number, payment: any) => sum + payment.amount,
        0,
    );
    const balanceDue = Math.max((rawOrder?.totalAmount || 0) - amountPaid, 0);

    const getProgress = (status: string): number => {
        const s = status?.toLowerCase();
        if (s === 'pending') return 25;
        if (s === 'in_progress') return 50;
        if (s === 'completed') return 75;
        if (s === 'delivered') return 100;
        return 0;
    };

    const handleDelete = () => {
        setDeleteModalVisible(true);
    };

    const handleStatusUpdate = async () => {
        try {
            await updateMutation.mutateAsync({ id: id as string, data: { status: selectedStatus } });
            setProgressModalVisible(false);
            const customerEmail = rawOrder?.customer?.email?.trim?.();
            showToast({
                message: isPaying && Boolean(customerEmail)
                    ? `Order update sent to ${customerEmail}.`
                    : 'Order status updated.',
                type: 'success'
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to update order status.';
            showToast({ message, type: 'error' });
        }
    };

    const handleAddPayment = async () => {
        const amount = paymentStatus === 'fully_paid' ? balanceDue : Number(paymentAmount);

        if (!Number.isFinite(amount) || amount <= 0) {
            showToast({ message: 'Enter a valid payment amount.', type: 'error' });
            return;
        }

        if (amount > balanceDue) {
            showToast({ message: 'Payment amount cannot exceed the remaining balance.', type: 'error' });
            return;
        }

        const status: PaymentStatusValue =
            paymentStatus === 'fully_paid' || amount >= balanceDue ? 'fully_paid' : 'partially_paid';

        try {
            await createPaymentMutation.mutateAsync({
                orderId: rawOrder.id,
                amount,
                status,
                paymentDate: new Date().toISOString(),
            });
            setPaymentAmount('');
            setPaymentModalVisible(false);
            showToast({ message: 'Payment recorded successfully.', type: 'success' });
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to record payment.';
            showToast({ message, type: 'error' });
        }
    };

    const orderCurrency = rawOrder?.currency || 'NGN';

    const handleShare = async () => {
        if (!rawOrder) return;
        try {
            const url = `${FE_BASE_URL}/public/order/${rawOrder.id}`;
            await Clipboard.setStringAsync(url);
            showToast({ message: 'Link copied to clipboard.', type: 'success' });
            await Share.share({ 
                title: `Order ${rawOrder.orderNumber || rawOrder.id}`,
                message: `View Order Receipt: ${url}`,
                url: url
            });
        } catch (error: any) {
            showToast({ message: error.message, type: 'error' });
        }
    };

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'Pending': return { bg: '#FEFCE8', text: Colors.gold };
            case 'In Progress': return { bg: '#FFFFFF', text: Colors.gold };
            case 'Completed': return { bg: '#F0FDF4', text: '#16A34A' };
            case 'Delivered': return { bg: '#ECFDF5', text: '#059669' };
            case 'Cancelled': return { bg: '#FEF2F2', text: '#EF4444' };
            default: return { bg: '#FFFFFF', text: Colors.textSecondary };
        }
    };

    const getPaymentStatusColor = (status?: string) => {
        if (status === 'fully_paid') {
            return '#16A34A';
        }

        if (status === 'partially_paid') {
            return Colors.text;
        }

        return Colors.error;
    };

    const handleDownload = async () => {
        if (!rawOrder) return;
        try {
            showToast({ message: 'Preparing PDF...', type: 'success' });
            const fileUri = `${FileSystem.documentDirectory}Order-${rawOrder.orderNumber || rawOrder.id}.pdf`;
            const downloadUrl = `${API_BASE_URL}/orders/${id}/pdf`;

            const { uri } = await FileSystem.downloadAsync(
                downloadUrl,
                fileUri,
                {
                    headers: {
                        'Authorization': `Bearer ${await require('../../src/utils/storage').storage.getItem('auth_token')}`
                    }
                }
            );

            await Sharing.shareAsync(uri, {
                mimeType: 'application/pdf',
                dialogTitle: `Order #${rawOrder.orderNumber || rawOrder.id} Receipt`,
                UTI: 'com.adobe.pdf'
            });
        } catch (error: any) {
            showToast({ message: 'Failed to download PDF.', type: 'error' });
            console.error('Download error:', error);
        }
    };

    if (isLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Order Details" showMore onBack={() => dismissToWithFallback(router, '/(tabs)/orders', '/(tabs)/orders')} />
                <SkeletonDetail sections={4} />
            </SafeAreaView>
        );
    }

    if (!rawOrder) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Order Details" showMore onBack={() => dismissToWithFallback(router, '/(tabs)/orders', '/(tabs)/orders')} />
                <View style={styles.centered}>
                    <Text>Order not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    const currentProgress = getProgress(rawOrder.status);

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader
                title={rawOrder.orderNumber || rawOrder.id}
                showMore={false}
                showDelete
                onBack={() => dismissToWithFallback(router, '/(tabs)/orders', '/(tabs)/orders')}
                onDelete={handleDelete}
                rightComponent={
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                        <TouchableOpacity onPress={handleDownload}>
                            <Ionicons name="download-outline" size={24} color={Colors.text} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleShare}>
                            <Ionicons name="share-social-outline" size={24} color={Colors.text} />
                        </TouchableOpacity>
                    </View>
                }
            />

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.topCard}>
                    <View style={styles.rowBetween}>
                        <Text style={styles.label}>Order Progress</Text>
                        <TouchableOpacity onPress={() => setProgressModalVisible(true)}>
                            <Text style={styles.updateText}>Update Status</Text>
                        </TouchableOpacity>
                    </View>
                    <View style={styles.statusRow}>
                        <View style={[styles.progressBadge, { backgroundColor: getStatusStyles(rawOrder.statusLabel).bg }]}>
                            <Text style={[styles.progressText, { color: getStatusStyles(rawOrder.statusLabel).text }]}>{rawOrder.statusLabel}</Text>
                        </View>
                        <Text style={styles.amountText}>
                            {getCurrencySymbol(orderCurrency)} {rawOrder.totalAmount.toLocaleString()}
                        </Text>
                    </View>
                </View>

                <View style={[styles.section, { borderTopWidth: 0, marginTop: -20 }]}>
                    <Text style={styles.sectionTitle}>Customer</Text>
                    <View style={styles.customerBox}>
                        <View style={styles.avatar}>
                            <Ionicons name="person" size={20} color={Colors.primary} />
                        </View>
                        <View style={styles.customerInfo}>
                            <Text style={styles.custName}>{rawOrder.customer?.name || 'Unknown'}</Text>
                            <Text style={styles.custPhone}>{rawOrder.customer?.phone || 'N/A'}</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Order Status</Text>
                    <View style={styles.grid}>
                        <View style={styles.gridItem}>
                            <Text style={styles.gridLabel}>Order Date</Text>
                            <Text style={styles.gridVal}>{new Date(rawOrder.orderDate).toLocaleDateString()}</Text>
                        </View>
                        <View style={styles.gridItem}>
                            <Text style={styles.gridLabel}>Delivery Date</Text>
                            <Text style={styles.gridVal}>
                                {rawOrder.deliveryDate ? new Date(rawOrder.deliveryDate).toLocaleDateString() : 'N/A'}
                            </Text>
                        </View>
                        <View style={styles.gridItem}>
                            <Text style={styles.gridLabel}>Point Of Sale</Text>
                            <Text style={styles.gridVal}>{rawOrder.orderSourceLabel}</Text>
                        </View>
                        <View style={styles.gridItem}>
                            <Text style={styles.gridLabel}>Payment Status</Text>
                            <Text style={[styles.gridVal, { color: getPaymentStatusColor(rawOrder.paymentStatus) }]}>
                                {rawOrder.paymentStatusLabel}
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Inventory Materials</Text>
                    {rawOrder.materials?.length ? (
                        <View style={styles.productsBox}>
                            {rawOrder.materials.map((item: any) => (
                                <View key={item.id} style={styles.productRow}>
                                    <View style={{ flex: 2 }}>
                                        <Text style={styles.pName}>{item.materialName}</Text>
                                        <Text style={styles.pDesc}>Used for this order</Text>
                                    </View>
                                    <Text style={[styles.pVal, { flex: 1, textAlign: 'right' }]}>
                                        {item.quantityUsed} {item.unit}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <Text style={styles.pDesc}>No inventory materials attached.</Text>
                    )}
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Products Breakdown</Text>
                    <View style={styles.productsBox}>
                        <View style={styles.tableHead}>
                            <Text style={[styles.tableLabel, { flex: 2 }]}>Product</Text>
                            <Text style={[styles.tableLabel, { flex: 1, textAlign: 'center' }]}>Qty</Text>
                            <Text style={[styles.tableLabel, { flex: 1, textAlign: 'right' }]}>Amount</Text>
                        </View>
                        {rawOrder.items.map((item: any) => (
                            <View key={item.id} style={styles.productRow}>
                                <View style={{ flex: 2 }}>
                                    <Text style={styles.pName}>{item.productName}</Text>
                                    <Text style={styles.pDesc}>{item.description}</Text>
                                </View>
                                <Text style={[styles.pVal, { flex: 1, textAlign: 'center' }]}>{item.quantity}</Text>
                                <Text style={[styles.pVal, { flex: 1, textAlign: 'right' }]}>
                                    {getCurrencySymbol(orderCurrency)} {item.totalPrice.toLocaleString()}
                                </Text>
                            </View>
                        ))}
                    </View>

                    <View style={styles.billBox}>
                        <View style={styles.billRow}>
                            <Text style={styles.billLabel}>Subtotal</Text>
                            <Text style={styles.billVal}>{getCurrencySymbol(orderCurrency)} {rawOrder.subtotal.toLocaleString()}</Text>
                        </View>
                        <View style={styles.billRow}>
                            <Text style={styles.billLabel}>Shipping & Handling</Text>
                            <Text style={styles.billVal}>{getCurrencySymbol(orderCurrency)} {rawOrder.shippingCost.toLocaleString()}</Text>
                        </View>
                        <View style={styles.billRow}>
                            <Text style={styles.billLabel}>VAT / Tax ({rawOrder.taxRate || 0}%)</Text>
                            <Text style={styles.billVal}>{getCurrencySymbol(orderCurrency)} {rawOrder.vatOrTax.toLocaleString()}</Text>
                        </View>
                        <View style={[styles.billRow, styles.totalRow]}>
                            <Text style={styles.totalLabel}>Total</Text>
                            <Text style={styles.totalVal}>{getCurrencySymbol(orderCurrency)} {rawOrder.totalAmount.toLocaleString()}</Text>
                        </View>
                        <View style={styles.billRow}>
                            <Text style={styles.billLabel}>Amount Paid</Text>
                            <Text style={styles.billVal}>{getCurrencySymbol(orderCurrency)} {amountPaid.toLocaleString()}</Text>
                        </View>
                        <View style={styles.billRow}>
                            <Text style={styles.billLabel}>Balance Due</Text>
                            <Text style={[styles.billVal, { color: Colors.primary }]}>
                                {getCurrencySymbol(orderCurrency)} {balanceDue.toLocaleString()}
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={styles.section}>
                    <View style={styles.rowBetween}>
                        <Text style={styles.sectionTitle}>Payments</Text>
                        <TouchableOpacity
                            disabled={balanceDue <= 0}
                            onPress={() => {
                                setPaymentStatus(balanceDue <= 0 ? 'fully_paid' : 'partially_paid');
                                setPaymentAmount('');
                                setPaymentModalVisible(true);
                            }}
                        >
                            <Text style={[styles.updateText, balanceDue <= 0 && styles.disabledText]}>
                                {balanceDue <= 0 ? 'Fully Paid' : 'Update Payment'}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {isPaymentsLoading ? (
                        <ActivityIndicator color={Colors.primary} />
                    ) : orderPayments.length > 0 ? (
                        <View style={styles.paymentsList}>
                            {orderPayments.map((payment: any) => (
                                <View key={payment.id} style={styles.paymentCard}>
                                    <View>
                                        <Text style={styles.paymentAmount}>
                                            {getCurrencySymbol(orderCurrency)} {payment.amount.toLocaleString()}
                                        </Text>
                                        <Text style={styles.paymentDate}>
                                            {new Date(payment.paymentDate).toLocaleDateString()}
                                        </Text>
                                    </View>
                                    <View style={styles.paymentBadge}>
                                        <Text style={styles.paymentBadgeText}>{payment.statusLabel}</Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <Text style={styles.emptyPaymentText}>No payments recorded for this order yet.</Text>
                    )}
                </View>
            </ScrollView>

            <View style={styles.actionFooter}>
                <PrimaryButton
                    title={balanceDue <= 0 ? 'Order Fully Paid' : 'Update Payment'}
                    onPress={() => {
                        setPaymentStatus(balanceDue <= 0 ? 'fully_paid' : 'partially_paid');
                        setPaymentAmount('');
                        setPaymentModalVisible(true);
                    }}
                    disabled={balanceDue <= 0}
                    loading={createPaymentMutation.isPending}
                />
            </View>

            <BottomSheetModal
                visible={isProgressModalVisible}
                onClose={() => setProgressModalVisible(false)}
            >
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Update Order Progress</Text>
                        <TouchableOpacity onPress={() => setProgressModalVisible(false)}>
                            <Ionicons name="close" size={24} color={Colors.text} />
                        </TouchableOpacity>
                    </View>
                    <View style={styles.modalBody}>
                        <View style={styles.progressBarBackground}>
                            <View style={[styles.progressBarFill, { width: `${getProgress(selectedStatus)}%`, backgroundColor: Colors.gold }]} />
                        </View>

                        {ORDER_STATUS_OPTIONS.map((item) => {
                            const isTerminal = rawOrder.status === 'delivered' || rawOrder.status === 'cancelled';
                            const isCompleted = rawOrder.status === 'completed';
                            const currentIdx = FLOW_ORDER.indexOf(rawOrder.status);
                            const itemIdx = FLOW_ORDER.indexOf(item.value);
                            
                            // Forward-only logic
                            let isDisabled = isTerminal || (isCompleted && item.value !== 'delivered' && item.value !== 'completed');
                            if (currentIdx !== -1 && itemIdx !== -1 && itemIdx < currentIdx) {
                                isDisabled = true;
                            }
                            
                            // Special case for cancelling
                            if (item.value === 'cancelled' && rawOrder.status !== 'pending' && rawOrder.status !== 'cancelled') {
                                isDisabled = true;
                            }

                            const isActive = selectedStatus === item.value;

                            return (
                                <TouchableOpacity
                                    key={item.value}
                                    style={[
                                        styles.statusOption,
                                        isActive && styles.statusOptionActive,
                                        isDisabled && styles.statusOptionDisabled
                                    ]}
                                    disabled={isDisabled}
                                    onPress={() => setSelectedStatus(item.value)}
                                >
                                    <View style={[styles.radio, isActive && styles.radioActive]}>
                                        {isActive && <View style={styles.radioInner} />}
                                    </View>
                                    <Text style={[
                                        styles.statusOptionLabel,
                                        isActive && { color: Colors.gold, fontWeight: Typography.weights.bold }
                                    ]}>
                                        {item.label}
                                    </Text>
                                    {updateMutation.isPending && isActive && (
                                        <ActivityIndicator size="small" color={Colors.primary} style={{ marginLeft: 'auto' }} />
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                    <View style={styles.modalFooter}>
                        <PrimaryButton 
                            title="Update" 
                            onPress={handleStatusUpdate}
                            loading={updateMutation.isPending}
                        />
                    </View>
                </View>
            </BottomSheetModal>

            <BottomSheetModal
                visible={isPaymentModalVisible}
                onClose={() => {
                    setPaymentModalVisible(false);
                    setPaymentAmount('');
                    setPaymentStatus(balanceDue <= 0 ? 'fully_paid' : 'partially_paid');
                }}
            >
                <View style={styles.sheetContent}>
                    <Text style={styles.sheetTitle}>Record Payment</Text>
                    <Text style={styles.sheetHint}>
                        Remaining balance: {getCurrencySymbol(orderCurrency)} {balanceDue.toLocaleString()}
                    </Text>
                    <View style={styles.paymentStatusRow}>
                        <TouchableOpacity
                            style={[styles.paymentStatusChip, paymentStatus === 'partially_paid' && styles.paymentStatusChipActive]}
                            onPress={() => setPaymentStatus('partially_paid')}
                        >
                            <Text style={[styles.paymentStatusChipText, paymentStatus === 'partially_paid' && styles.paymentStatusChipTextActive]}>
                                Partial Payment
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.paymentStatusChip, paymentStatus === 'fully_paid' && styles.paymentStatusChipActive]}
                            onPress={() => {
                                setPaymentStatus('fully_paid');
                                setPaymentAmount(String(balanceDue));
                            }}
                        >
                            <Text style={[styles.paymentStatusChipText, paymentStatus === 'fully_paid' && styles.paymentStatusChipTextActive]}>
                                Full Payment
                            </Text>
                        </TouchableOpacity>
                    </View>
                    {paymentStatus === 'partially_paid' ? (
                        <View style={styles.sheetInput}>
                            <Text style={styles.sheetCurrency}>{getCurrencySymbol(orderCurrency)}</Text>
                            <TextInput
                                style={styles.sheetTextInput}
                                value={paymentAmount}
                                onChangeText={setPaymentAmount}
                                keyboardType="numeric"
                                placeholder="0.00"
                            />
                        </View>
                    ) : (
                        <View style={styles.paymentSummaryBox}>
                            <Text style={styles.paymentSummaryLabel}>Payment to record</Text>
                            <Text style={styles.paymentSummaryValue}>
                                {getCurrencySymbol(orderCurrency)} {balanceDue.toLocaleString()}
                            </Text>
                        </View>
                    )}
                    <Text style={styles.sheetHelperText}>
                        {paymentStatus === 'fully_paid'
                            ? 'This will clear the remaining balance and mark the order as fully paid.'
                            : `Outstanding after payment: ${getCurrencySymbol(orderCurrency)} ${Math.max(balanceDue - (Number(paymentAmount) || 0), 0).toLocaleString()}`}
                    </Text>
                    <PrimaryButton
                        title={paymentStatus === 'fully_paid' ? 'Mark as Fully Paid' : 'Save Payment'}
                        onPress={handleAddPayment}
                        loading={createPaymentMutation.isPending}
                    />
                </View>
            </BottomSheetModal>

            <DeleteConfirmModal
                visible={isDeleteModalVisible}
                onClose={() => setDeleteModalVisible(false)}
                title="Delete Order"
                message={`Are you sure you want to delete order ${rawOrder.orderNumber || rawOrder.id}? All associated payment records will be removed.`}
                isDeleting={deleteMutation.isPending}
                onConfirm={async () => {
                    try {
                        await deleteMutation.mutateAsync(id as string);
                        setDeleteModalVisible(false);
                        goBackWithFallback(router, '/(tabs)/orders');
                    } catch (error) {
                        // Error handled by mutation
                    }
                }}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        padding: 24,
    },
    topCard: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 16,
    },
    rowBetween: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    label: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    updateText: {
        fontSize: 12,
        color: Colors.primary,
        fontWeight: Typography.weights.bold,
    },
    disabledText: {
        color: Colors.textSecondary,
    },
    statusRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    progressBadge: {
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 12,
    },
    progressText: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
    },
    amountText: {
        fontSize: 24,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    section: {
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        marginBottom: 8,
    },
    customerBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFFBE6', // Light gold tint
        alignItems: 'center',
        justifyContent: 'center',
    },
    customerInfo: {
        flex: 1,
        marginLeft: 12,
    },
    custName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    custPhone: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 12,
    },
    gridItem: {
        width: '47%',
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        padding: 14,
        backgroundColor: Colors.white,
    },
    gridLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 6,
    },
    gridVal: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    productsBox: {
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 16,
        overflow: 'hidden',
    },
    tableHead: {
        flexDirection: 'row',
        backgroundColor: Colors.white,
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    tableLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        fontWeight: Typography.weights.bold,
        textTransform: 'uppercase',
    },
    productRow: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    pName: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
        marginBottom: 4,
    },
    pDesc: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    pVal: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: Typography.weights.medium,
    },
    billBox: {
        marginTop: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 16,
        backgroundColor: Colors.white,
        gap: 12,
    },
    billRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    billLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    billVal: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: Typography.weights.medium,
    },
    totalRow: {
        marginTop: 8,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    totalVal: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    paymentsList: {
        gap: 12,
    },
    paymentCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        backgroundColor: Colors.white,
    },
    paymentAmount: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    paymentDate: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    paymentBadge: {
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 8,
        backgroundColor: '#FDFCFB',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    paymentBadgeText: {
        fontSize: 10,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
    },
    actionFooter: {
        padding: 24,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
        backgroundColor: Colors.white,
    },
    modalContent: {
        backgroundColor: Colors.white,
        padding: 24,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    modalBody: {
        marginBottom: 24,
    },
    progressBarBackground: {
        height: 8,
        backgroundColor: '#F1F5F9',
        borderRadius: 4,
        marginBottom: 20,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 4,
    },
    statusOption: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 12,
    },
    statusOptionActive: {
        backgroundColor: '#FFFBEB',
        borderColor: Colors.gold,
    },
    statusOptionDisabled: {
        opacity: 0.5,
    },
    statusOptionLabel: {
        fontSize: 14,
        color: Colors.text,
        marginLeft: 12,
    },
    radio: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: Colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    radioActive: {
        borderColor: Colors.gold,
    },
    radioInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: Colors.gold,
    },
    modalFooter: {
        marginTop: 8,
    },
    sheetContent: {
        padding: 24,
        backgroundColor: Colors.white,
    },
    sheetTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 8,
    },
    sheetHint: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 24,
    },
    paymentStatusRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 24,
    },
    paymentStatusChip: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    paymentStatusChipActive: {
        borderColor: Colors.primary,
        backgroundColor: '#EFF6FF',
    },
    paymentStatusChipText: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
    },
    paymentStatusChipTextActive: {
        color: Colors.primary,
    },
    sheetInput: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        marginBottom: 12,
    },
    sheetCurrency: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        marginRight: 8,
    },
    sheetTextInput: {
        flex: 1,
        height: 56,
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    paymentSummaryBox: {
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        padding: 16,
        backgroundColor: '#F9FAFB',
        marginBottom: 12,
    },
    paymentSummaryLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    paymentSummaryValue: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    sheetHelperText: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 24,
    },
    emptyPaymentText: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginTop: 12,
    },
});
