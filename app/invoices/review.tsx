import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { BottomSheetModal } from '../../src/components/BottomSheetModal';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useInvoiceStore } from '../../src/stores/invoice.store';
import { useCreateInvoice } from '../../src/hooks/useInvoices';
import { goBackWithFallback, INVOICE_FLOW_ROUTES } from '../../src/utils/flow-navigation';
import { buildInvoiceCreatePayload, formatInvoiceMoney } from '../../src/utils/invoice';
import { getPaymentStatusLabel } from '../../src/utils/payment-normalizers';
import { PaymentStatusValue } from '../../src/types/payment.types';
import { useSubscriptionStore } from '../../src/stores/subscription.store';

export default function ReviewInvoiceScreen() {
    const router = useRouter();
    const store = useInvoiceStore();
    const createMutation = useCreateInvoice();
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [createdInvoiceId, setCreatedInvoiceId] = useState<string | null>(null);
    const [createdInvoiceNumber, setCreatedInvoiceNumber] = useState<string | null>(null);
    const [successCustomerEmail, setSuccessCustomerEmail] = useState<string | null>(null);
    const isPaying = useSubscriptionStore((state) => state.isPaying);

    const handleSave = async () => {
        try {
            if (!store.orderId && (!store.customerId || store.items.length === 0)) {
                Alert.alert("Missing details", "Select a customer and add at least one product before creating an invoice.");
                return;
            }

            const payload = buildInvoiceCreatePayload(store);
            const response: any = await createMutation.mutateAsync(payload);
            const responsePayload = response?.data ?? response;
            const invoice =
                responsePayload?.invoice ||
                responsePayload?.data?.invoice ||
                response?.invoice ||
                response?.data?.invoice ||
                response?.data?.data?.invoice;

            setCreatedInvoiceId(invoice?.id || null);
            setCreatedInvoiceNumber(invoice?.invoiceNumber || null);
            setSuccessCustomerEmail(customerRecord.email?.trim() || null);
            store.reset();
            setShowSuccessModal(true);
        } catch (error) {
            Alert.alert("Error", "Failed to create invoice");
        }
    };

    const customerRecord =
        store.customer && typeof store.customer === 'object'
            ? store.customer as { name?: string; phone?: string; email?: string }
            : {};
    const customerName = customerRecord.name || 'Unknown Customer';
    const customerPhone = customerRecord.phone || customerRecord.email || 'N/A';
    const shouldShowCustomerEmailSent =
        isPaying && Boolean(successCustomerEmail?.trim());
    const dueDate = new Date(store.dueDate).toLocaleDateString();
    const invoiceDate = new Date(store.invoiceDate).toLocaleDateString();

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Review & Send Invoice" />

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.previewContainer}>
                    {/* Simulated PDF Preview */}
                    <View style={styles.invoiceHead}>
                        <View style={styles.logoPlaceholder}>
                            <Text style={styles.logoText}>C</Text>
                        </View>
                        <View style={styles.invoiceMeta}>
                            <Text style={styles.invoiceTitle}>INVOICE</Text>
                            <Text style={styles.invoiceId}>DRAFT</Text>
                        </View>
                    </View>

                    <View style={styles.billingInfo}>
                        <View>
                            <Text style={styles.infoLabel}>Billed to</Text>
                            <Text style={styles.infoValue}>{customerName}</Text>
                            <Text style={styles.infoSub}>{customerPhone}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={[styles.infoLabel, { textAlign: 'right' }]}>Date</Text>
                            <Text style={[styles.infoValue, { textAlign: 'right' }]}>{invoiceDate}</Text>
                            <Text style={styles.infoSub}>Due: {dueDate}</Text>
                        </View>
                    </View>

                    <View style={styles.tableHead}>
                        <Text style={[styles.tableLabel, { flex: 2 }]}>Items</Text>
                        <Text style={[styles.tableLabel, { flex: 1, textAlign: 'center' }]}>Qty</Text>
                        <Text style={[styles.tableLabel, { flex: 1, textAlign: 'right' }]}>Amount</Text>
                    </View>

                    {store.items.map((item, idx) => (
                        <View style={styles.tableRow} key={idx}>
                            <View style={{ flex: 2 }}>
                                <Text style={styles.itemName}>{item.name}</Text>
                                <Text style={styles.itemDesc}>{item.desc}</Text>
                            </View>
                            <Text style={[styles.itemData, { flex: 1, textAlign: 'center' }]}>{item.qty}</Text>
                            <Text style={[styles.itemData, { flex: 1, textAlign: 'right' }]}>{formatInvoiceMoney(item.amount, store.currency)}</Text>
                        </View>
                    ))}

                    <View style={styles.invoiceFooter}>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Subtotal</Text>
                            <Text style={styles.summaryValue}>{formatInvoiceMoney(store.subtotal, store.currency)}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>VAT ({store.vat}%)</Text>
                            <Text style={styles.summaryValue}>{formatInvoiceMoney(store.taxAmount, store.currency)}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Shipping & Handling</Text>
                            <Text style={styles.summaryValue}>{formatInvoiceMoney(store.shipping, store.currency)}</Text>
                        </View>
                        {store.discount > 0 ? (
                            <View style={styles.summaryRow}>
                                <Text style={styles.summaryLabel}>Discount</Text>
                                <Text style={styles.summaryValue}>- {formatInvoiceMoney(store.discount, store.currency)}</Text>
                            </View>
                        ) : null}
                        {store.advancePayment > 0 ? (
                            <View style={styles.summaryRow}>
                                <Text style={styles.summaryLabel}>Amount Paid</Text>
                                <Text style={styles.summaryValue}>- {formatInvoiceMoney(store.advancePayment, store.currency)}</Text>
                            </View>
                        ) : null}
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Payment Status</Text>
                            <Text style={styles.summaryValue}>{getPaymentStatusLabel(store.paymentStatus as PaymentStatusValue)}</Text>
                        </View>
                        <View style={[styles.summaryRow, styles.totalRow]}>
                            <Text style={styles.totalLabel}>Total</Text>
                            <Text style={styles.totalValue}>{formatInvoiceMoney(store.total, store.currency)}</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.actions}>
                    <PrimaryButton
                        title={createMutation.isPending ? "Generating Invoice..." : "Save & Send Invoice"}
                        onPress={handleSave}
                        disabled={createMutation.isPending}
                    />
                    <TouchableOpacity style={styles.editBtn} onPress={() => goBackWithFallback(router, INVOICE_FLOW_ROUTES.payment)}>
                        <Text style={styles.editBtnText}>Edit details</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>

            <BottomSheetModal visible={showSuccessModal} onClose={() => setShowSuccessModal(false)}>
                <View style={styles.successCard}>
                    <View style={styles.successIconBox}>
                        <Ionicons name="checkmark-sharp" size={40} color="#16A34A" />
                    </View>
                    <Text style={styles.successTitle}>Invoice created successfully</Text>
                    {shouldShowCustomerEmailSent ? (
                        <Text style={styles.successSubtitle}>
                            {`Invoice sent to ${successCustomerEmail?.trim()}.`}
                        </Text>
                    ) : null}
                    {createdInvoiceNumber ? (
                        <Text style={styles.successSubtitle}>{createdInvoiceNumber}</Text>
                    ) : null}
                    <TouchableOpacity
                        style={styles.viewInvoiceBtn}
                        onPress={() => {
                            setShowSuccessModal(false);
                            router.replace(createdInvoiceId ? `/invoices/${createdInvoiceId}` : '/invoices');
                        }}
                    >
                        <Text style={styles.viewInvoiceBtnText}>View invoice details</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.secondaryBtn}
                        onPress={() => {
                            setShowSuccessModal(false);
                            router.replace('/invoices');
                        }}
                    >
                        <Text style={styles.secondaryBtnText}>Back to invoices</Text>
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
        padding: 24,
    },
    previewContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 24,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 32,
    },
    invoiceHead: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 32,
    },
    logoPlaceholder: {
        width: 40,
        height: 40,
        borderRadius: 8,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoText: {
        color: Colors.white,
        fontWeight: Typography.weights.bold,
        fontSize: 20,
    },
    invoiceMeta: {
        alignItems: 'flex-end',
    },
    invoiceTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.extrabold,
        color: Colors.text,
    },
    invoiceId: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    billingInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 32,
    },
    infoLabel: {
        fontSize: 10,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    infoValue: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    infoSub: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    tableHead: {
        flexDirection: 'row',
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
        marginBottom: 12,
    },
    tableLabel: {
        fontSize: 10,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
    },
    tableRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 24,
    },
    itemName: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    itemDesc: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    itemData: {
        fontSize: 12,
        color: Colors.text,
    },
    invoiceFooter: {
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    summaryLabel: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    summaryValue: {
        fontSize: 10,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    totalRow: {
        marginTop: 8,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    totalLabel: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    totalValue: {
        fontSize: 14,
        fontWeight: Typography.weights.extrabold,
        color: Colors.primary,
    },
    actions: {
        gap: 16,
    },
    editBtn: {
        height: 52,
        alignItems: 'center',
        justifyContent: 'center',
    },
    editBtnText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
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
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        textAlign: 'center',
        marginBottom: 8,
    },
    successSubtitle: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginBottom: 24,
    },
    viewInvoiceBtn: {
        width: '100%',
        height: 52,
        backgroundColor: Colors.primary,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
    },
    viewInvoiceBtnText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.white,
    },
    secondaryBtn: {
        paddingVertical: 16,
    },
    secondaryBtnText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
    },
});
