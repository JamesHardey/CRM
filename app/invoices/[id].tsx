import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { useInvoice, useUpdateInvoice, useDeleteInvoice } from '../../src/hooks/useInvoices';
import { useCreatePayment, usePayments } from '../../src/hooks/usePayments';
import { invoiceService } from '../../src/services/invoice.service';
import { storage } from '../../src/utils/storage';
import { dismissToWithFallback, goBackWithFallback } from '../../src/utils/flow-navigation';
import { DeleteConfirmModal } from '../../src/components/DeleteConfirmModal';
import { SkeletonDetail } from '../../src/components/Skeleton';
import { useToast } from '../../src/components/Toast';
import { useSubscriptionStore } from '../../src/stores/subscription.store';
import {
    formatInvoiceMoney,
    getInvoiceStatusStyle,
    normalizeInvoice,
} from '../../src/utils/invoice';
import { PaymentStatusValue } from '../../src/types/payment.types';

const PAYMENT_OPTIONS: Array<{ value: PaymentStatusValue; label: string }> = [
    { value: 'partially_paid', label: 'Part payment' },
    { value: 'fully_paid', label: 'Fully paid' },
];

const FE_BASE_URL = 'https://tool.cuttoshape.com';

export default function InvoiceDetailScreen() {
    const { id } = useLocalSearchParams();
    const invoiceId = Array.isArray(id) ? id[0] : id;
    const router = useRouter();
    const [isUpdateModalVisible, setUpdateModalVisible] = useState(false);
    const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);
    const [isDownloading, setDownloading] = useState(false);
    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentStatus, setPaymentStatus] = useState<PaymentStatusValue>('partially_paid');
    const { showToast } = useToast();
    const isPaying = useSubscriptionStore((state) => state.isPaying);

    const { data: responseData, isLoading, refetch } = useInvoice(invoiceId || '');
    const updateMutation = useUpdateInvoice();
    const deleteMutation = useDeleteInvoice();
    const createPaymentMutation = useCreatePayment();

    const rawInvoice = responseData?.invoice;
    const invoice = rawInvoice ? normalizeInvoice(rawInvoice) : null;
    const shouldShowCustomerEmailSent =
        isPaying && Boolean(invoice?.customerEmail?.trim());
    const { data: paymentsData } = usePayments(invoice?.orderId ? { orderId: invoice.orderId } : undefined);
    const orderPayments = useMemo(
        () => (paymentsData?.payments || []).filter((payment) => payment.orderId === invoice?.orderId),
        [invoice?.orderId, paymentsData?.payments],
    );
    const paidFromPayments = orderPayments.reduce((sum, payment) => sum + payment.amount, 0);
    const amountPaid = invoice ? Math.max(invoice.paid, paidFromPayments) : 0;
    const outstanding = invoice ? Math.max(invoice.total - amountPaid, 0) : 0;

    const handleShare = async () => {
        if (!invoice) return;

        try {
            const url = `${FE_BASE_URL}/public/invoice/${invoice.id}`;
            await Clipboard.setStringAsync(url);
            await Share.share({
                title: `Invoice ${invoice.invoiceNumber}`,
                message: `View Invoice: ${url}`,
                url,
            });
        } catch (error) {
            Alert.alert('Share failed', 'We could not share this invoice right now.');
        }
    };

    const handleDownload = async () => {
        if (!invoice || !invoiceId) return;

        try {
            setDownloading(true);
            const fileUri = `${FileSystem.documentDirectory}${invoice.invoiceNumber}.pdf`;
            const token = await storage.getItem('auth_token');
            const { uri } = await FileSystem.downloadAsync(
                invoiceService.getPdfUrl(invoiceId),
                fileUri,
                token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
            );

            await Sharing.shareAsync(uri, {
                mimeType: 'application/pdf',
                dialogTitle: `${invoice.invoiceNumber} PDF`,
                UTI: 'com.adobe.pdf',
            });
        } catch (error) {
            Alert.alert('Download failed', 'We could not prepare this invoice PDF. Please try again.');
        } finally {
            setDownloading(false);
        }
    };

    const handleAddPayment = async () => {
        if (!invoice?.orderId || !invoiceId) {
            Alert.alert('Missing order', 'This invoice is not linked to an order, so payment cannot be recorded.');
            return;
        }

        const amount = paymentStatus === 'fully_paid' ? outstanding : Number(paymentAmount);

        if (!Number.isFinite(amount) || amount <= 0) {
            Alert.alert('Invalid amount', 'Enter a valid payment amount.');
            return;
        }

        if (amount > outstanding + 0.01) {
            Alert.alert('Invalid amount', 'Payment amount cannot exceed the outstanding balance.');
            return;
        }

        const finalStatus: PaymentStatusValue =
            paymentStatus === 'fully_paid' || amount >= outstanding - 0.01
                ? 'fully_paid'
                : 'partially_paid';

        try {
            await createPaymentMutation.mutateAsync({
                orderId: invoice.orderId,
                amount,
                status: finalStatus,
                paymentDate: new Date().toISOString(),
            });
            await updateMutation.mutateAsync({
                id: invoiceId,
                data: { status: finalStatus },
            });
            setPaymentAmount('');
            setUpdateModalVisible(false);
            await refetch();
            const customerEmail = invoice?.customerEmail?.trim();
            showToast({
                message: isPaying && Boolean(customerEmail)
                    ? `Invoice update sent to ${customerEmail}.`
                    : 'Payment recorded successfully.',
                type: 'success',
            });
        } catch (error) {
            Alert.alert('Payment failed', 'We could not record this payment. Please try again.');
        }
    };

    if (isLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Invoice Details" showMore onBack={() => dismissToWithFallback(router, '/invoices', '/invoices')} />
                <SkeletonDetail sections={4} />
            </SafeAreaView>
        );
    }

    if (!invoice || !invoiceId) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Invoice Details" showMore onBack={() => dismissToWithFallback(router, '/invoices', '/invoices')} />
                <View style={styles.centered}>
                    <Text>Invoice not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    const statusStyle = getInvoiceStatusStyle(invoice.status);
    const isFullyPaid = outstanding <= 0.01 || invoice.status === 'fully_paid';

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader
                title={invoice.invoiceNumber}
                showMore={false}
                onBack={() => dismissToWithFallback(router, '/invoices', '/invoices')}
                rightComponent={
                    <View style={styles.headerActions}>
                        <TouchableOpacity onPress={handleShare}>
                            <Ionicons name="share-social-outline" size={24} color={Colors.text} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleDownload} disabled={isDownloading}>
                            <Ionicons name="download-outline" size={24} color={Colors.text} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setDeleteModalVisible(true)}>
                            <Ionicons name="trash-outline" size={24} color={Colors.error} />
                        </TouchableOpacity>
                    </View>
                }
            />

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.topCard}>
                    <Text style={styles.amountText}>{formatInvoiceMoney(invoice.total, invoice.currency)}</Text>
                    <View style={styles.statusRow}>
                        <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                            <Text style={[styles.statusText, { color: statusStyle.text }]}>{invoice.statusLabel}</Text>
                        </View>
                        <Text style={styles.outstandingText}>
                            Outstanding: <Text style={{ color: outstanding <= 0.01 ? Colors.success : Colors.error }}>{formatInvoiceMoney(outstanding, invoice.currency)}</Text>
                        </Text>
                    </View>

                    <View style={styles.customerBox}>
                        <View style={styles.avatar}>
                            <Ionicons name="person" size={20} color={Colors.primary} />
                        </View>
                        <View style={styles.customerInfo}>
                            <Text style={styles.customerName}>{invoice.customerName}</Text>
                            <Text style={styles.customerSub}>{invoice.customerPhone || 'No phone'}</Text>
                            <Text style={styles.customerSub}>{invoice.customerEmail || 'No email'}</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.detailsSection}>
                    <Text style={styles.sectionTitle}>Invoice Info</Text>
                    <View style={styles.infoGrid}>
                        <View style={styles.infoItem}>
                            <Text style={styles.infoLabel}>Invoice Date</Text>
                            <Text style={styles.infoValue}>{invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString() : 'N/A'}</Text>
                        </View>
                        <View style={styles.infoItem}>
                            <Text style={styles.infoLabel}>Due Date</Text>
                            <Text style={styles.infoValue}>{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : 'N/A'}</Text>
                        </View>
                    </View>

                    <Text style={styles.sectionTitle}>Products Breakdown</Text>
                    <View style={styles.breakdownTable}>
                        <View style={styles.tableHeader}>
                            <Text style={[styles.tableLabel, { flex: 2 }]}>Product</Text>
                            <Text style={[styles.tableLabel, { flex: 1, textAlign: 'center' }]}>Qty</Text>
                            <Text style={[styles.tableLabel, { flex: 1, textAlign: 'right' }]}>Amount</Text>
                        </View>
                        {invoice.items.map((item) => (
                            <View key={item.id} style={styles.tableRow}>
                                <View style={{ flex: 2 }}>
                                    <Text style={styles.itemName}>{item.name}</Text>
                                    {item.description ? <Text style={styles.itemDesc}>{item.description}</Text> : null}
                                </View>
                                <Text style={[styles.itemValue, { flex: 1, textAlign: 'center' }]}>{item.quantity}</Text>
                                <Text style={[styles.itemValue, { flex: 1, textAlign: 'right' }]}>
                                    {formatInvoiceMoney(item.total, invoice.currency)}
                                </Text>
                            </View>
                        ))}
                    </View>

                    <View style={styles.invoiceFooter}>
                        <View style={styles.footerRow}>
                            <Text style={styles.footerLabel}>Subtotal</Text>
                            <Text style={styles.footerValue}>{formatInvoiceMoney(invoice.subtotal, invoice.currency)}</Text>
                        </View>
                        <View style={styles.footerRow}>
                            <Text style={styles.footerLabel}>Shipping & Handling</Text>
                            <Text style={styles.footerValue}>{formatInvoiceMoney(invoice.shipping, invoice.currency)}</Text>
                        </View>
                        <View style={styles.footerRow}>
                            <Text style={styles.footerLabel}>VAT {invoice.taxRate > 0 ? `(${invoice.taxRate}%)` : ''}</Text>
                            <Text style={styles.footerValue}>{formatInvoiceMoney(invoice.tax, invoice.currency)}</Text>
                        </View>
                        {invoice.discount > 0 ? (
                            <View style={styles.footerRow}>
                                <Text style={styles.footerLabel}>Discount</Text>
                                <Text style={styles.footerValue}>- {formatInvoiceMoney(invoice.discount, invoice.currency)}</Text>
                            </View>
                        ) : null}
                        {amountPaid > 0 ? (
                            <View style={styles.footerRow}>
                                <Text style={styles.footerLabel}>Amount Paid</Text>
                                <Text style={styles.footerValue}>- {formatInvoiceMoney(amountPaid, invoice.currency)}</Text>
                            </View>
                        ) : null}
                        <View style={[styles.footerRow, styles.grandTotalRow]}>
                            <Text style={styles.grandTotalLabel}>Total</Text>
                            <Text style={styles.grandTotalValue}>{formatInvoiceMoney(invoice.total, invoice.currency)}</Text>
                        </View>
                    </View>

                    {invoice.notes ? (
                        <>
                            <Text style={styles.sectionTitle}>Notes</Text>
                            <Text style={styles.notes}>{invoice.notes}</Text>
                        </>
                    ) : null}
                </View>
            </ScrollView>

            <View style={styles.footer}>
                {isFullyPaid ? (
                    <View style={styles.paidBadge}>
                        <Ionicons name="checkmark-circle" size={20} color="#16A34A" />
                        <Text style={styles.paidText}>Fully Paid</Text>
                    </View>
                ) : (
                    <PrimaryButton
                        title="Record Payment"
                        onPress={() => setUpdateModalVisible(true)}
                    />
                )}
            </View>

            <UpdatePaymentModal
                visible={isUpdateModalVisible}
                onClose={() => setUpdateModalVisible(false)}
                onUpdate={handleAddPayment}
                amount={paymentAmount}
                onAmountChange={setPaymentAmount}
                selectedStatus={paymentStatus}
                onStatusChange={setPaymentStatus}
                outstanding={outstanding}
                currency={invoice.currency}
                isUpdating={createPaymentMutation.isPending || updateMutation.isPending}
            />

            <DeleteConfirmModal
                visible={isDeleteModalVisible}
                onClose={() => setDeleteModalVisible(false)}
                title="Delete Invoice"
                message={`Are you sure you want to delete invoice ${invoice.invoiceNumber}? This action cannot be undone.`}
                isDeleting={deleteMutation.isPending}
                onConfirm={async () => {
                    try {
                        await deleteMutation.mutateAsync(invoiceId);
                        setDeleteModalVisible(false);
                        goBackWithFallback(router, '/invoices');
                    } catch (error) {
                        Alert.alert('Delete failed', 'We could not delete this invoice. Please try again.');
                    }
                }}
            />
        </SafeAreaView>
    );
}

function UpdatePaymentModal({
    visible,
    onClose,
    onUpdate,
    amount,
    onAmountChange,
    selectedStatus,
    onStatusChange,
    outstanding,
    currency,
    isUpdating,
}: {
    visible: boolean;
    onClose: () => void;
    onUpdate: () => void;
    amount: string;
    onAmountChange: (value: string) => void;
    selectedStatus: PaymentStatusValue;
    onStatusChange: (value: PaymentStatusValue) => void;
    outstanding: number;
    currency: string;
    isUpdating: boolean;
}) {
    return (
        <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Record Payment</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color={Colors.text} />
                        </TouchableOpacity>
                    </View>
                    <View style={styles.modalBody}>
                        {PAYMENT_OPTIONS.map((option) => (
                            <TouchableOpacity
                                key={option.value}
                                style={[styles.statusOption, selectedStatus === option.value && styles.statusOptionActive]}
                                onPress={() => onStatusChange(option.value)}
                            >
                                <View style={[styles.radio, selectedStatus === option.value && styles.radioActive]}>
                                    {selectedStatus === option.value && <View style={styles.radioInner} />}
                                </View>
                                <Text style={styles.statusOptionText}>{option.label}</Text>
                            </TouchableOpacity>
                        ))}

                        {selectedStatus === 'partially_paid' ? (
                            <View style={styles.paymentInputBox}>
                                <Text style={styles.label}>Payment Amount</Text>
                                <TextInput
                                    style={styles.statusInput}
                                    keyboardType="decimal-pad"
                                    value={amount}
                                    onChangeText={onAmountChange}
                                    placeholder="0.00"
                                />
                            </View>
                        ) : null}
                        <Text style={[styles.totalHint, { color: outstanding <= 0.01 ? Colors.success : Colors.error }]}>Outstanding: {formatInvoiceMoney(outstanding, currency)}</Text>
                    </View>
                    <View style={styles.modalFooter}>
                        <PrimaryButton title={isUpdating ? "Saving..." : "Save Payment"} onPress={onUpdate} disabled={isUpdating} />
                    </View>
                </View>
            </View>
        </Modal>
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
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    content: {
        padding: 24,
    },
    topCard: {
        alignItems: 'center',
        padding: 24,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 24,
    },
    amountText: {
        fontSize: 32,
        fontWeight: Typography.weights.extrabold,
        color: Colors.text,
        marginBottom: 8,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 24,
    },
    statusBadge: {
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
    },
    outstandingText: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    customerBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        width: '100%',
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F5F3FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    customerInfo: {
        flex: 1,
        marginLeft: 12,
    },
    customerName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 2,
    },
    customerSub: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    detailsSection: {
        gap: 16,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        marginTop: 8,
    },
    infoGrid: {
        flexDirection: 'row',
        gap: 32,
    },
    infoItem: {
        gap: 4,
    },
    infoLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    infoValue: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    breakdownTable: {
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        padding: 16,
    },
    tableHeader: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
        paddingBottom: 12,
        marginBottom: 12,
    },
    tableLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    tableRow: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    itemName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    itemDesc: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    itemValue: {
        fontSize: 14,
        color: Colors.text,
    },
    invoiceFooter: {
        gap: 12,
        paddingTop: 16,
    },
    footerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    footerLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    footerValue: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    grandTotalRow: {
        marginTop: 8,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    grandTotalLabel: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    grandTotalValue: {
        fontSize: 16,
        fontWeight: Typography.weights.extrabold,
        color: Colors.primary,
    },
    notes: {
        fontSize: 14,
        color: Colors.text,
        lineHeight: 20,
    },
    footer: {
        padding: 24,
        paddingBottom: 40,
    },
    paidBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 52,
        backgroundColor: '#F0FDF4',
        borderRadius: 12,
    },
    paidText: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: '#16A34A',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 24,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    modalBody: {
        padding: 24,
    },
    statusOption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    statusOptionActive: {
        backgroundColor: '#FFFBEB',
    },
    statusOptionText: {
        fontSize: 16,
        color: Colors.text,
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
        borderColor: '#D97706',
    },
    radioInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#D97706',
    },
    paymentInputBox: {
        marginTop: 24,
        gap: 8,
    },
    label: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    statusInput: {
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        paddingHorizontal: 16,
        fontSize: 16,
        color: Colors.text,
        backgroundColor: '#FFFFFF',
    },
    totalHint: {
        fontSize: 12,
        color: Colors.textSecondary,
        textAlign: 'right',
        marginTop: 12,
    },
    modalFooter: {
        padding: 24,
        paddingBottom: 40,
    },
});
