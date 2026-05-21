import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { BottomSheetModal } from '../../src/components/BottomSheetModal';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useInvoiceStore } from '../../src/stores/invoice.store';
import { getStringParam, goBackWithFallback, INVOICE_FLOW_ROUTES } from '../../src/utils/flow-navigation';

export default function CustomerDetailsScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { customer, order, orderSource, setOrderSource } = useInvoiceStore();
    const [isPOSModalVisible, setPOSModalVisible] = useState(false);
    const [selectedPOS, setSelectedPOS] = useState<any>(
        orderSource ? { id: orderSource, name: orderSource.replace(/_/g, ' ') } : null,
    );
    const returnTo = getStringParam(params.returnTo) || INVOICE_FLOW_ROUTES.products;
    const isExistingOrderInvoice = Boolean(order);
    const customerRecord =
        customer && typeof customer === 'object'
            ? customer as { name?: string }
            : null;

    const posOptions = [
        { id: 'walk-in', name: 'Walk-in', icon: 'walk-outline', color: '#6B7280' },
        { id: 'whatsapp', name: 'WhatsApp', icon: 'logo-whatsapp', color: '#22C55E' },
        { id: 'phone', name: 'Phone Contact', icon: 'call-outline', color: '#3B82F6' },
        { id: 'instagram', name: 'Instagram', icon: 'logo-instagram', color: '#E1306C' },
        { id: 'facebook', name: 'Facebook', icon: 'logo-facebook', color: '#1877F2' },
        { id: 'tiktok', name: 'TikTok', icon: 'logo-tiktok', color: '#000000' },
        { id: 'pinterest', name: 'Pinterest', icon: 'logo-pinterest', color: '#E60023' },
        { id: 'referral', name: 'Referral', icon: 'people-outline', color: '#F59E0B' },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Customer details" onBack={() => goBackWithFallback(router, returnTo)} />

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.form}>
                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Select Customer</Text>
                        <TouchableOpacity
                            style={[styles.selectBtn, isExistingOrderInvoice && styles.selectBtnDisabled]}
                            onPress={() =>
                                isExistingOrderInvoice
                                    ? undefined
                                    : router.push({
                                        pathname: INVOICE_FLOW_ROUTES.customerLookup,
                                        params: { returnTo },
                                    })
                            }
                            disabled={isExistingOrderInvoice}
                        >
                            <View style={styles.selectMain}>
                                <Ionicons name="person-outline" size={20} color={Colors.primary} />
                                <Text style={styles.selectText}>{customerRecord?.name || 'Select a customer'}</Text>
                            </View>
                            {isExistingOrderInvoice ? null : (
                                <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
                            )}
                        </TouchableOpacity>
                        {isExistingOrderInvoice ? (
                            <Text style={styles.helperText}>
                                Existing order invoices must use the order customer.
                            </Text>
                        ) : null}
                    </View>

                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Select Point Of Sale (Optional)</Text>
                        <TouchableOpacity
                            style={[styles.selectBtn, isExistingOrderInvoice && styles.selectBtnDisabled]}
                            onPress={() => setPOSModalVisible(true)}
                            disabled={isExistingOrderInvoice}
                        >
                            <View style={styles.selectMain}>
                                <Ionicons name="storefront-outline" size={20} color={Colors.textSecondary} />
                                <Text style={styles.selectText}>{selectedPOS ? selectedPOS.name : 'Select where the customer find you?'}</Text>
                            </View>
                            {isExistingOrderInvoice ? (
                                <Ionicons name="lock-closed-outline" size={18} color={Colors.textSecondary} />
                            ) : (
                                <Ionicons name="chevron-down" size={18} color={Colors.textSecondary} />
                            )}
                        </TouchableOpacity>
                        {isExistingOrderInvoice ? (
                            <Text style={styles.helperText}>
                                Point of sale is inherited from the existing order.
                            </Text>
                        ) : null}
                    </View>
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <PrimaryButton
                    title="Continue"
                    onPress={() => router.push(INVOICE_FLOW_ROUTES.payment)}
                    disabled={!customer}
                />
            </View>

            <POSModal
                visible={isPOSModalVisible}
                onClose={() => setPOSModalVisible(false)}
                options={posOptions}
                selectedId={selectedPOS?.id}
                onSelect={(pos: any) => {
                    setSelectedPOS(pos);
                    setOrderSource(pos.id);
                    setPOSModalVisible(false);
                }}
            />
        </SafeAreaView>
    );
}

function POSModal({ visible, onClose, options, selectedId, onSelect }: any) {
    return (
        <BottomSheetModal visible={visible} onClose={onClose}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Select Point Of Sale</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color={Colors.text} />
                        </TouchableOpacity>
                    </View>
                    <View style={styles.modalBody}>
                        <View style={styles.posGrid}>
                            {options.map((pos: any) => (
                                <TouchableOpacity
                                    key={pos.id}
                                    style={[styles.posItem, selectedId === pos.id && styles.posItemActive]}
                                    onPress={() => onSelect(pos)}
                                >
                                    <View style={[styles.posIcon, { backgroundColor: selectedId === pos.id ? '#FFFBEB' : '#FFFFFF' }]}>
                                        <Ionicons name={pos.icon} size={24} color={pos.color} />
                                    </View>
                                    <Text style={styles.posLabel}>{pos.name}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                    <View style={styles.modalFooter}>
                        <PrimaryButton title="Select" onPress={onClose} />
                    </View>
                </View>
        </BottomSheetModal>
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
    selectBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        paddingHorizontal: 16,
    },
    selectMain: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    selectText: {
        fontSize: 14,
        color: Colors.textSecondary,
        textTransform: 'capitalize',
    },
    selectBtnDisabled: {
        backgroundColor: '#F9FAFB',
    },
    helperText: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    footer: {
        padding: 24,
        paddingBottom: 40,
    },
    modalContent: {
        backgroundColor: Colors.white,
        paddingHorizontal: 24,
        paddingBottom: 32,
        maxHeight: '80%',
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
        color: Colors.text,
    },
    modalBody: {
        paddingBottom: 16,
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
        marginBottom: 16,
    },
    posItemActive: {
        // Active border or background if needed
    },
    posIcon: {
        width: 48,
        height: 48,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#FFFFFF',
    },
    posLabel: {
        fontSize: 10,
        color: Colors.textSecondary,
        textAlign: 'center',
    },
    modalFooter: {
        paddingTop: 8,
    }
});
