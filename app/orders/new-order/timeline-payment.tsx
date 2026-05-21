import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { AppHeader } from '../../../src/components/AppHeader';
import { BottomSheetModal } from '../../../src/components/BottomSheetModal';
import { PrimaryButton } from '../../../src/components/PrimaryButton';
import { useToast } from '../../../src/components/Toast';
import { useOrderStore } from '../../../src/stores/order.store';
import { CustomerItem } from '../../../src/types/customer.types';
import { Colors } from '../../../src/theme/colors';
import { Typography } from '../../../src/theme/typography';
import { getCustomerRouteParams, getStringParam, goBackWithFallback, ORDER_FLOW_ROUTES } from '../../../src/utils/flow-navigation';
import { formatNumericInput, parseNumericInput } from '../../../src/utils/number-input';

const paymentOptions = [
    { id: 'no_payment', label: 'No Payment' },
    { id: 'partially_paid', label: 'Partial Payment' },
    { id: 'fully_paid', label: 'Full Payment' },
] as const;

export default function TimelinePaymentScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { showToast } = useToast();
    const {
        customer,
        orderDate,
        deliveryDate,
        pos: selectedPos,
        orderSourceCustom,
        paymentStatus,
        partialAmount,
        subtotal,
        shipping,
        vat,
        total,
        setTimeline,
        setPayment,
    } = useOrderStore();
    const fallbackCustomer = useMemo<CustomerItem | null>(() => {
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
    }, [params]);
    const orderCustomer = customer || fallbackCustomer;
    const normalizeDate = (value?: string | Date | null) => {
        if (!value) return null;
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return null;
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    };
    const today = normalizeDate(new Date()) || new Date();

    const [localOrderDate, setLocalOrderDate] = useState(
        normalizeDate(orderDate) || today
    );
    const [localDeliveryDate, setLocalDeliveryDate] = useState(
        normalizeDate(deliveryDate) ||
        new Date(today.getFullYear(), today.getMonth(), today.getDate() + 14)
    );
    const [showPosModal, setShowPosModal] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [pickerMode, setPickerMode] = useState<'order' | 'delivery' | null>(null);
    const [localPos, setLocalPos] = useState(
        selectedPos || { id: 'whatsapp', name: 'WhatsApp', icon: 'logo-whatsapp', color: '#25D366' }
    );
    const [localOrderSourceCustom, setLocalOrderSourceCustom] = useState(orderSourceCustom || '');
    const [localPaymentStatus, setLocalPaymentStatus] = useState(paymentStatus);
    const [localPartialAmount, setLocalPartialAmount] = useState(
        partialAmount > 0 ? String(partialAmount) : ''
    );

    const posChannels = [
        { id: 'walk_in', name: 'Walk-in', icon: 'storefront-outline', color: '#6366F1' },
        { id: 'phone', name: 'Phone contact', icon: 'call-outline', color: '#2563EB' },
        { id: 'instagram', name: 'Instagram', icon: 'logo-instagram', color: '#E1306C' },
        { id: 'facebook', name: 'Facebook', icon: 'logo-facebook', color: '#1877F2' },
        { id: 'tiktok', name: 'TikTok', icon: 'musical-notes-outline', color: '#111827' },
        { id: 'pinterest', name: 'Pinterest', icon: 'logo-pinterest', color: '#E60023' },
        { id: 'whatsapp', name: 'WhatsApp', icon: 'logo-whatsapp', color: '#25D366' },
        { id: 'referral', name: 'Referral', icon: 'people-outline', color: '#F59E0B' },
        { id: 'other', name: 'Other', icon: 'sparkles-outline', color: '#6B7280' },
    ] as const;

    const selectedPaymentLabel =
        paymentOptions.find((option) => option.id === localPaymentStatus)?.label || 'No Payment';
    const computedTotal = subtotal + shipping + vat;
    const effectiveTotal = Number.isFinite(total) && total > 0 ? total : computedTotal;

    const formatDateLabel = (value: Date) =>
        `${String(value.getDate()).padStart(2, '0')}/${String(value.getMonth() + 1).padStart(2, '0')}/${value.getFullYear()}`;

    const handleNativeDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
        if (event.type === 'dismissed' || !selectedDate) {
            setPickerMode(null);
            return;
        }

        const nextDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());

        if (pickerMode === 'order') {
            setLocalOrderDate(nextDate);
            if (localDeliveryDate < nextDate) {
                setLocalDeliveryDate(nextDate);
            }
        } else if (pickerMode === 'delivery') {
            setLocalDeliveryDate(nextDate < localOrderDate ? localOrderDate : nextDate);
        }

        if (Platform.OS === 'android') {
            setPickerMode(null);
        }
    };

    const handleReview = () => {
        const parsedOrderDate = localOrderDate;
        const parsedDeliveryDate = localDeliveryDate;

        if (!parsedOrderDate || Number.isNaN(parsedOrderDate.getTime())) {
            showToast({ message: 'Enter a valid order date.', type: 'error' });
            return;
        }

        if (!parsedDeliveryDate || Number.isNaN(parsedDeliveryDate.getTime())) {
            showToast({ message: 'Enter a valid delivery date.', type: 'error' });
            return;
        }

        if (parsedDeliveryDate < parsedOrderDate) {
            showToast({ message: 'Delivery date cannot be before order date.', type: 'error' });
            return;
        }

        if (!Number.isFinite(effectiveTotal) || effectiveTotal <= 0) {
            showToast({ message: 'Order total is invalid. Please review products and pricing.', type: 'error' });
            return;
        }

        let amountToSave = 0;
        if (localPaymentStatus === 'partially_paid') {
            amountToSave = parseNumericInput(localPartialAmount) || 0;
            if (!Number.isFinite(amountToSave) || amountToSave <= 0) {
                showToast({ message: 'Enter a valid partial payment amount.', type: 'error' });
                return;
            }

            if (amountToSave >= effectiveTotal) {
                showToast({ message: 'Partial payment must be less than the total amount.', type: 'error' });
                return;
            }
        }

        if (localPaymentStatus === 'fully_paid') {
            amountToSave = effectiveTotal;
        }

        if (localPos.id === 'other' && !localOrderSourceCustom.trim()) {
            showToast({ message: 'Enter a custom source for Other.', type: 'error' });
            return;
        }

        setTimeline(
            parsedOrderDate.toISOString(),
            parsedDeliveryDate.toISOString(),
            localPos as any,
            localPos.id === 'other' ? localOrderSourceCustom.trim() : '',
        );
        setPayment(localPaymentStatus, amountToSave);
        router.push({
            pathname: ORDER_FLOW_ROUTES.review,
            params: getCustomerRouteParams(orderCustomer),
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Timeline & Payment Overview" onBack={() => goBackWithFallback(router, ORDER_FLOW_ROUTES.measurement)} />

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Order Date</Text>
                    <View style={[styles.dateInput, styles.dateInputDisabled]}>
                        <Ionicons name="calendar-outline" size={20} color={Colors.textSecondary} />
                        <Text style={[styles.dateText, styles.dateTextDisabled]}>{formatDateLabel(localOrderDate)}</Text>
                    </View>
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Delivery Date</Text>
                    <TouchableOpacity style={styles.dateInput} onPress={() => setPickerMode('delivery')} activeOpacity={0.82}>
                        <Ionicons name="calendar-outline" size={20} color={Colors.textSecondary} />
                        <Text style={styles.dateText}>{formatDateLabel(localDeliveryDate)}</Text>
                        <View style={styles.dateInputTrailing}>
                            <Ionicons name="chevron-down" size={18} color={Colors.textSecondary} />
                        </View>
                    </TouchableOpacity>
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Select Point of Sale</Text>
                    <TouchableOpacity style={styles.selectInput} onPress={() => setShowPosModal(true)}>
                        <View style={styles.selectContent}>
                            <Ionicons name={localPos.icon as keyof typeof Ionicons.glyphMap} size={20} color={localPos.color} />
                            <Text style={styles.selectText}>{localPos.name}</Text>
                        </View>
                        <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                    {localPos.id === 'other' ? (
                        <TextInput
                            style={styles.sourceInput}
                            value={localOrderSourceCustom}
                            onChangeText={setLocalOrderSourceCustom}
                            placeholder="e.g. YouTube, LinkedIn, Radio Ad, Billboard"
                            autoCapitalize="words"
                        />
                    ) : null}
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Payment Status</Text>
                    <TouchableOpacity style={styles.selectInput} onPress={() => setShowPaymentModal(true)}>
                        <Text style={styles.selectText}>{selectedPaymentLabel}</Text>
                        <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                {localPaymentStatus !== 'no_payment' && (
                    <View style={styles.summaryCard}>
                        <Text style={styles.summaryTitle}>Payment Summary</Text>
                        <Text style={styles.summaryAmount}>
                            {localPaymentStatus === 'fully_paid'
                                ? `Full payment: ${effectiveTotal.toLocaleString()}`
                                : `Amount paid: ${(parseNumericInput(localPartialAmount) || 0).toLocaleString()}`}
                        </Text>
                    </View>
                )}
            </ScrollView>

            <View style={styles.footer}>
                <PrimaryButton title="Review Order" onPress={handleReview} />
            </View>

            {Platform.OS === 'android' && pickerMode !== null ? (
                <DateTimePicker
                    value={pickerMode === 'order' ? localOrderDate : localDeliveryDate}
                    mode="date"
                    display="default"
                    minimumDate={pickerMode === 'delivery' ? localOrderDate : undefined}
                    onChange={handleNativeDateChange}
                />
            ) : null}

            <BottomSheetModal visible={Platform.OS === 'ios' && pickerMode !== null} onClose={() => setPickerMode(null)}>
                <View style={styles.dateSheetContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>
                            {pickerMode === 'order' ? 'Select Order Date' : 'Select Delivery Date'}
                        </Text>
                        <TouchableOpacity onPress={() => setPickerMode(null)}>
                            <Text style={styles.doneText}>Done</Text>
                        </TouchableOpacity>
                    </View>
                    {pickerMode !== null ? (
                        <View style={styles.datePickerWrap}>
                            <DateTimePicker
                                value={pickerMode === 'order' ? localOrderDate : localDeliveryDate}
                                mode="date"
                                display="spinner"
                                minimumDate={pickerMode === 'delivery' ? localOrderDate : undefined}
                                onChange={handleNativeDateChange}
                                style={styles.datePicker}
                            />
                        </View>
                    ) : null}
                </View>
            </BottomSheetModal>

            <BottomSheetModal visible={showPosModal} onClose={() => setShowPosModal(false)}>
                <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Point of Sale</Text>
                            <TouchableOpacity onPress={() => setShowPosModal(false)}>
                                <Ionicons name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.posGrid}>
                            {posChannels.map((channel) => (
                                <TouchableOpacity
                                    key={channel.id}
                                    style={styles.posItem}
                                    onPress={() => {
                                        setLocalPos(channel as any);
                                        setShowPosModal(false);
                                    }}
                                >
                                    <View style={styles.posIconBox}>
                                        <Ionicons
                                            name={channel.icon as keyof typeof Ionicons.glyphMap}
                                            size={24}
                                            color={channel.color}
                                        />
                                    </View>
                                    <Text style={styles.posText}>{channel.name}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                </View>
            </BottomSheetModal>

            <BottomSheetModal visible={showPaymentModal} onClose={() => setShowPaymentModal(false)}>
                <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Update Payment Status</Text>
                            <TouchableOpacity onPress={() => setShowPaymentModal(false)}>
                                <Ionicons name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.paymentOptions}>
                            {paymentOptions.map((option) => (
                                <TouchableOpacity
                                    key={option.id}
                                    style={[
                                        styles.paymentOption,
                                        localPaymentStatus === option.id && styles.selectedPaymentOption,
                                    ]}
                                    onPress={() => setLocalPaymentStatus(option.id)}
                                >
                                    <Ionicons
                                        name={localPaymentStatus === option.id ? 'radio-button-on' : 'radio-button-off'}
                                        size={20}
                                        color={localPaymentStatus === option.id ? Colors.primary : Colors.border}
                                    />
                                    <Text style={styles.paymentOptionText}>{option.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {localPaymentStatus === 'partially_paid' && (
                            <View style={styles.partialInputGroup}>
                                <Text style={styles.label}>Paid amount</Text>
                                <TextInput
                                    style={styles.amountInput}
                                    keyboardType="numeric"
                                    value={localPartialAmount}
                                    onChangeText={(value) => setLocalPartialAmount(formatNumericInput(value))}
                                    placeholder="0.00"
                                />
                            </View>
                        )}

                        <View style={styles.modalFooter}>
                            <PrimaryButton title="Update" onPress={() => setShowPaymentModal(false)} />
                        </View>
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
    formGroup: {
        marginBottom: 24,
    },
    label: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
        marginBottom: 8,
    },
    dateInput: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        height: 56,
        backgroundColor: Colors.white,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: Colors.border,
    },
    dateText: {
        marginLeft: 12,
        fontSize: 14,
        color: Colors.text,
        fontWeight: Typography.weights.medium,
        flex: 1,
    },
    dateInputDisabled: {
        backgroundColor: '#FFFFFF',
    },
    dateTextDisabled: {
        color: Colors.textSecondary,
    },
    dateInputTrailing: {
        marginLeft: 12,
    },
    sourceInput: {
        marginTop: 12,
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 14,
        color: Colors.text,
        backgroundColor: Colors.white,
    },
    selectInput: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        height: 56,
        backgroundColor: Colors.white,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: Colors.border,
    },
    selectContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    selectText: {
        fontSize: 14,
        color: Colors.text,
    },
    summaryCard: {
        padding: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
    },
    summaryTitle: {
        fontSize: 12,
        color: Colors.textSecondary,
        textTransform: 'uppercase',
        marginBottom: 8,
    },
    summaryAmount: {
        fontSize: 16,
        color: Colors.text,
        fontWeight: Typography.weights.bold,
    },
    footer: {
        padding: 24,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    modalContent: {
        backgroundColor: Colors.white,
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    dateSheetContent: {
        backgroundColor: Colors.white,
        paddingHorizontal: 24,
        paddingBottom: 12,
    },
    datePickerWrap: {
        alignItems: 'center',
        paddingTop: 8,
        paddingBottom: 16,
    },
    datePicker: {
        alignSelf: 'center',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
    },
    doneText: {
        fontSize: 15,
        fontWeight: Typography.weights.semibold,
        color: Colors.primary,
    },
    posGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
        justifyContent: 'space-between',
    },
    posItem: {
        width: '21%',
        alignItems: 'center',
        gap: 8,
    },
    posIconBox: {
        width: 56,
        height: 56,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
    },
    posText: {
        fontSize: 10,
        color: Colors.textSecondary,
        textAlign: 'center',
    },
    paymentOptions: {
        gap: 16,
    },
    paymentOption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    selectedPaymentOption: {
        borderColor: Colors.primary,
        backgroundColor: '#EFF6FF',
    },
    paymentOptionText: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    partialInputGroup: {
        marginBottom: 24,
    },
    amountInput: {
        height: 56,
        borderWidth: 1.5,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        backgroundColor: Colors.white,
    },
    modalFooter: {
        paddingTop: 8,
    },
});
