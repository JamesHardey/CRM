import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { BottomSheetModal } from '../../src/components/BottomSheetModal';
import { useInvoiceStore } from '../../src/stores/invoice.store';
import { formatCurrencyAmount, getCurrencySymbol } from '../../src/utils/currency';
import { normalizePaymentStatus } from '../../src/utils/invoice';
import { getPaymentStatusLabel } from '../../src/utils/payment-normalizers';
import { formatNumericInput, parseNumericInput } from '../../src/utils/number-input';

const PAYMENT_OPTIONS = [
    { value: 'no_payment', label: 'No Payment' },
    { value: 'partially_paid', label: 'Partially Paid' },
    { value: 'fully_paid', label: 'Fully Paid' },
];

export default function PaymentDetailsScreen() {
    const router = useRouter();
    const {
        paymentStatus,
        setPaymentStatus,
        notes,
        setNotes,
        invoiceDate,
        dueDate,
        setInvoiceDate,
        setDueDate,
        setDeliveryDate,
        setPaymentDate,
        advancePayment,
        setAdvancePayment,
        total,
        currency,
    } = useInvoiceStore();
    const [activeDateField, setActiveDateField] = useState<'invoice' | 'due' | null>(null);
    const [isPaymentStatusVisible, setPaymentStatusVisible] = useState(false);

    const parseDate = (value: string) => {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? new Date() : date;
    };

    const formatDate = (value: string) => {
        const date = parseDate(value);
        return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
    };

    const serializeDate = (value: Date) =>
        new Date(value.getFullYear(), value.getMonth(), value.getDate()).toISOString();

    const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
        if (!activeDateField || event.type === 'dismissed' || !selectedDate) {
            setActiveDateField(null);
            return;
        }

        const normalizedDate = new Date(
            selectedDate.getFullYear(),
            selectedDate.getMonth(),
            selectedDate.getDate(),
        );

        if (activeDateField === 'invoice') {
            const nextInvoiceDate = serializeDate(normalizedDate);
            setInvoiceDate(nextInvoiceDate);
            setPaymentDate(nextInvoiceDate);

            if (parseDate(dueDate) < normalizedDate) {
                const nextDueDate = serializeDate(normalizedDate);
                setDueDate(nextDueDate);
                setDeliveryDate(nextDueDate);
            }
        } else {
            const invoiceDateValue = parseDate(invoiceDate);
            const nextDueDate = normalizedDate < invoiceDateValue ? invoiceDateValue : normalizedDate;
            const serializedDueDate = serializeDate(nextDueDate);
            setDueDate(serializedDueDate);
            setDeliveryDate(serializedDueDate);
        }

        if (Platform.OS === 'android') {
            setActiveDateField(null);
        }
    };

    const normalizedPaymentStatus = normalizePaymentStatus(paymentStatus, advancePayment, total);
    const shouldShowPartialAmount = normalizedPaymentStatus === 'partially_paid';
    const shouldShowPaymentSummary = normalizedPaymentStatus !== 'partially_paid';

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Payment details" />

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.form}>
                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Invoice Date</Text>
                        <TouchableOpacity style={[styles.dateInput, styles.dateInputDisabled]} disabled>
                            <Text style={styles.dateText}>{formatDate(invoiceDate)}</Text>
                            <Ionicons name="lock-closed-outline" size={18} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Due Date</Text>
                        <TouchableOpacity style={styles.dateInput} onPress={() => setActiveDateField('due')}>
                            <Text style={styles.dateText}>{formatDate(dueDate)}</Text>
                            <Ionicons name="calendar-outline" size={20} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Payment Status</Text>
                        <TouchableOpacity style={styles.selectInput} onPress={() => setPaymentStatusVisible(true)}>
                            <Text style={styles.selectText}>{getPaymentStatusLabel(normalizedPaymentStatus)}</Text>
                            <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    {shouldShowPartialAmount ? (
                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Amount Paid</Text>
                            <View style={styles.amountInputWrap}>
                                <Text style={styles.currencyPrefix}>{getCurrencySymbol(currency)}</Text>
                                <TextInput
                                    style={styles.amountInput}
                                    keyboardType="decimal-pad"
                                    value={advancePayment ? formatNumericInput(String(advancePayment)) : ''}
                                    placeholder="0.00"
                                    onChangeText={(value) => {
                                        const parsed = parseNumericInput(value);
                                        setAdvancePayment(Number.isFinite(parsed) ? parsed : 0);
                                    }}
                                />
                            </View>
                            <Text style={styles.helperText}>
                                Total invoice value: {formatCurrencyAmount(total, currency)}
                            </Text>
                        </View>
                    ) : null}

                    {shouldShowPaymentSummary ? (
                        <View style={styles.paymentSummaryBox}>
                            <View>
                                <Text style={styles.paymentSummaryLabel}>Payment to record</Text>
                                <Text style={styles.paymentSummaryValue}>
                                    {normalizedPaymentStatus === 'fully_paid'
                                        ? formatCurrencyAmount(total, currency)
                                        : formatCurrencyAmount(0, currency)}
                                </Text>
                            </View>
                            <Text style={styles.helperText}>
                                {normalizedPaymentStatus === 'fully_paid'
                                    ? 'The full invoice value will be marked as paid.'
                                    : 'No payment will be recorded for this invoice.'}
                            </Text>
                        </View>
                    ) : null}

                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Additional Information (optional)</Text>
                        <TextInput
                            style={[styles.input, { height: 100, textAlignVertical: 'top', paddingTop: 12 }]}
                            placeholder="Add your note manually"
                            multiline
                            value={notes}
                            onChangeText={setNotes}
                        />
                    </View>
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <PrimaryButton
                    title="Review Invoice"
                    onPress={() => router.push('/invoices/review')}
                />
            </View>

            {Platform.OS === 'android' && activeDateField !== null ? (
                <DateTimePicker
                    value={activeDateField === 'invoice' ? parseDate(invoiceDate) : parseDate(dueDate)}
                    mode="date"
                    display="default"
                    minimumDate={activeDateField === 'due' ? parseDate(invoiceDate) : undefined}
                    onChange={handleDateChange}
                />
            ) : null}

            <BottomSheetModal visible={Platform.OS === 'ios' && activeDateField !== null} onClose={() => setActiveDateField(null)}>
                <View style={styles.dateSheetContent}>
                    <View style={styles.dateSheetHeader}>
                        <Text style={styles.modalTitle}>
                            {activeDateField === 'invoice' ? 'Select Invoice Date' : 'Select Due Date'}
                        </Text>
                        <TouchableOpacity onPress={() => setActiveDateField(null)}>
                            <Text style={styles.doneText}>Done</Text>
                        </TouchableOpacity>
                    </View>
                    {activeDateField !== null ? (
                        <View style={styles.datePickerWrap}>
                            <DateTimePicker
                                value={activeDateField === 'invoice' ? parseDate(invoiceDate) : parseDate(dueDate)}
                                mode="date"
                                display="spinner"
                                minimumDate={activeDateField === 'due' ? parseDate(invoiceDate) : undefined}
                                onChange={handleDateChange}
                                style={styles.datePicker}
                            />
                        </View>
                    ) : null}
                </View>
            </BottomSheetModal>

            <BottomSheetModal visible={isPaymentStatusVisible} onClose={() => setPaymentStatusVisible(false)}>
                <View style={styles.dateSheetContent}>
                    <View style={styles.dateSheetHeader}>
                        <Text style={styles.modalTitle}>Select Payment Status</Text>
                        <TouchableOpacity onPress={() => setPaymentStatusVisible(false)}>
                            <Ionicons name="close" size={24} color={Colors.text} />
                        </TouchableOpacity>
                    </View>
                    {PAYMENT_OPTIONS.map((option) => {
                        const isSelected = normalizedPaymentStatus === option.value;

                        return (
                            <TouchableOpacity
                                key={option.value}
                                style={[styles.paymentOption, isSelected && styles.paymentOptionActive]}
                                onPress={() => {
                                    setPaymentStatus(option.value);
                                    if (option.value === 'no_payment') {
                                        setAdvancePayment(0);
                                    }
                                    if (option.value === 'fully_paid') {
                                        setAdvancePayment(total);
                                    }
                                    setPaymentStatusVisible(false);
                                }}
                            >
                                <Text style={[styles.paymentOptionText, isSelected && styles.paymentOptionTextActive]}>
                                    {option.label}
                                </Text>
                                {isSelected ? (
                                    <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                                ) : null}
                            </TouchableOpacity>
                        );
                    })}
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
    form: {
        gap: 24,
    },
    formGroup: {
        gap: 8,
    },
    label: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    dateInput: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        paddingHorizontal: 16,
    },
    dateText: {
        fontSize: 14,
        color: Colors.text,
    },
    dateInputDisabled: {
        backgroundColor: '#F9FAFB',
    },
    selectInput: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        paddingHorizontal: 16,
    },
    selectText: {
        fontSize: 14,
        color: Colors.text,
    },
    amountInputWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        paddingHorizontal: 16,
    },
    currencyPrefix: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginRight: 8,
    },
    amountInput: {
        flex: 1,
        fontSize: 14,
        color: Colors.text,
    },
    helperText: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    paymentSummaryBox: {
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        padding: 16,
        gap: 8,
        backgroundColor: '#F9FAFB',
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
    input: {
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        paddingHorizontal: 16,
        fontSize: 14,
    },
    footer: {
        padding: 24,
        paddingBottom: 40,
    },
    dateSheetContent: {
        backgroundColor: Colors.white,
        paddingHorizontal: 24,
        paddingBottom: 12,
    },
    dateSheetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
    },
    datePickerWrap: {
        alignItems: 'center',
        paddingTop: 8,
        paddingBottom: 16,
    },
    datePicker: {
        alignSelf: 'center',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    doneText: {
        fontSize: 15,
        fontWeight: Typography.weights.semibold,
        color: Colors.primary,
    },
    paymentOption: {
        minHeight: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    paymentOptionActive: {
        borderColor: Colors.primary,
        backgroundColor: '#F0F9FF',
    },
    paymentOptionText: {
        fontSize: 14,
        color: Colors.text,
    },
    paymentOptionTextActive: {
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
});
