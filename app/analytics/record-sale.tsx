import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, FlatList, Image, ActivityIndicator, Alert, Platform, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { Ionicons } from '@expo/vector-icons';
import { AccessRestrictedState } from '../../src/components/AccessRestrictedState';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { getEmojiImageUri } from '../../src/utils/emoji';
import { useMe, usePermissions } from '../../src/hooks/useAuth';
import { useCustomers } from '../../src/hooks/useCustomers';
import { useProducts } from '../../src/hooks/useInventory';
import { useCreateSaleEntry } from '../../src/hooks/useAnalytics';
import { useSubscription } from '../../src/hooks/useSubscription';
import { salesChannels } from '../../src/utils/analytics-helpers';
import { formatDate } from '../../src/utils/helpers';
import { goBackWithFallback } from '../../src/utils/flow-navigation';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { BottomSheetModal } from '../../src/components/BottomSheetModal';
import { useAuthStore } from '../../src/stores/auth.store';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { formatNumericInput, parseNumericInput } from '../../src/utils/number-input';

export default function RecordSaleScreen() {
    const { width } = useWindowDimensions();
    const router = useRouter();
    const { currentCurrency } = useCurrencyStore();
    const storeUser = useAuthStore((state) => state.user);
    const { data: meUser } = useMe();
    const user = meUser || storeUser;
    const { data: permissions } = usePermissions(!!user);
    const { checkGate } = useSubscription();
    const canAccessAnalytics =
        checkGate('viewAnalytics') &&
        (!!user?.isBusinessOwner || !!permissions?.analytics?.view);

    // Hooks
    const { data: customersData, isLoading: isCustomersLoading } = useCustomers() as any;
    const { data: productsData, isLoading: isProductsLoading } = useProducts() as any;
    const customers = customersData?.data?.customers || [];
    const products = productsData?.products || [];
    const createSaleMutation = useCreateSaleEntry();

    // Form State
    const [customer, setCustomer] = useState<any>(null);
    const [amount, setAmount] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<any>(null);
    const [paymentStatus, setPaymentStatus] = useState('pending');
    const [paymentAmount, setPaymentAmount] = useState('');
    const [pos, setPos] = useState('walk_in');
    const [orderDate, setOrderDate] = useState(new Date());
    const [deliveryDate, setDeliveryDate] = useState(new Date());
    const [notes, setNotes] = useState('');
    const [activeDateField, setActiveDateField] = useState<'order' | 'delivery' | null>(null);

    // Modal State
    const [isCustomerModalVisible, setIsCustomerModalVisible] = useState(false);
    const [isProductModalVisible, setIsProductModalVisible] = useState(false);
    const [isStatusModalVisible, setIsStatusModalVisible] = useState(false);
    const [isPOSModalVisible, setIsPOSModalVisible] = useState(false);
    const [isSuccessModalVisible, setIsSuccessModalVisible] = useState(false);
    const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);
    const currencyCode = currentCurrency || 'NGN';

    const generateOrderNumber = () => {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `ORD-${year}-${month}${random}`;
    };

    const handleSave = () => {
        if (!customer) {
            Alert.alert('Error', 'Please select a customer');
            return;
        }
        if (!amount || (parseNumericInput(amount) || 0) <= 0) {
            Alert.alert('Error', 'Please enter a valid amount');
            return;
        }
        if (!selectedProduct) {
            Alert.alert('Error', 'Please select a product/service');
            return;
        }

        const saleAmount = parseNumericInput(amount) || 0;
        const enteredPaymentAmount = parseNumericInput(paymentAmount) || 0;
        const advancePayment =
            paymentStatus === 'fully_paid'
                ? saleAmount
                : paymentStatus === 'partially_paid'
                    ? enteredPaymentAmount
                    : 0;

        if (paymentStatus === 'partially_paid' && advancePayment <= 0) {
            Alert.alert('Error', 'Please enter the amount paid so far');
            return;
        }

        if (advancePayment > saleAmount) {
            Alert.alert('Error', 'Payment amount cannot be greater than the sale amount');
            return;
        }

        const orderData = {
            orderNumber: generateOrderNumber(),
            customer: customer?.id
                ? { id: customer.id }
                : {
                    name: customer.name,
                    phone: customer.phone,
                    email: customer.email || '',
                    address: customer.address || '',
                },
            orderDate: orderDate.toISOString(),
            deliveryDate: deliveryDate.toISOString(),
            items: [
                {
                    productId: selectedProduct.id || undefined,
                    name: selectedProduct.name,
                    description: selectedProduct.description || selectedProduct.name,
                    unitPrice: saleAmount,
                    quantity: 1,
                    price: saleAmount,
                },
            ],
            totalAmount: saleAmount,
            advancePayment,
            status: 'pending',
            notes: notes,
            shippingCost: 0,
            vatOrTax: 0,
            measurements: {},
            orderSource: pos,
            currency: currencyCode,
            paymentDate: advancePayment > 0 ? orderDate.toISOString() : undefined,
        };

        createSaleMutation.mutate(
            {
                orderData,
            },
            {
                onSuccess: (response: any) => {
                    const payload = response?.data || response;
                    const orderId = payload?.order?.id || payload?.id || null;
                    setCreatedOrderId(orderId);
                    setIsSuccessModalVisible(true);
                },
                onError: (error: any) => {
                    Alert.alert('Error', error?.message || 'Failed to record sale');
                }
            }
        );
    };

    const getPOSIcon = (id: string) => {
        const channel = salesChannels.find(c => c.id === id);
        return channel?.icon || 'help-circle-outline';
    };

    const getPOSName = (id: string) => {
        const channel = salesChannels.find(c => c.id === id);
        return channel?.name || 'Other';
    };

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

        if (activeDateField === 'order') {
            setOrderDate(normalizedDate);
            if (deliveryDate < normalizedDate) {
                setDeliveryDate(normalizedDate);
            }
        } else {
            setDeliveryDate(normalizedDate < orderDate ? orderDate : normalizedDate);
        }

        if (Platform.OS === 'android') {
            setActiveDateField(null);
        }
    };

    if (user && !canAccessAnalytics) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Record Sales" onBack={() => goBackWithFallback(router, '/analytics')} />
                <AccessRestrictedState
                    title="Sales recording is restricted"
                    message="Only users who can access analytics for this business can record sales from this screen."
                    icon="lock-closed-outline"
                    actionLabel="Back to Analytics"
                    onActionPress={() => goBackWithFallback(router, '/analytics')}
                />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Record Sales" onBack={() => goBackWithFallback(router, '/analytics')} />

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.formSection}>
                    <Text style={styles.label}>Select Customer</Text>
                    <TouchableOpacity
                        style={styles.selectBox}
                        onPress={() => setIsCustomerModalVisible(true)}
                    >
                        <Text style={[styles.selectText, customer && styles.activeSelectText]}>
                            {customer ? customer.name : 'Choose from or add a new customer'}
                        </Text>
                        <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                <View style={styles.formSection}>
                    <Text style={styles.label}>Sale Amount</Text>
                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={styles.input}
                            placeholder="Enter amount"
                            value={amount}
                            onChangeText={(value) => setAmount(formatNumericInput(value))}
                            keyboardType="numeric"
                        />
                        <Text style={styles.currencySuffix}>{currencyCode}</Text>
                    </View>
                </View>

                <View style={styles.formSection}>
                    <Text style={styles.label}>Product/Service</Text>
                    <TouchableOpacity
                        style={styles.selectBox}
                        onPress={() => setIsProductModalVisible(true)}
                    >
                        <Text style={[styles.selectText, selectedProduct && styles.activeSelectText]}>
                            {selectedProduct ? selectedProduct.name : 'Choose from or add a new product'}
                        </Text>
                        <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
                    </TouchableOpacity>
                </View>

                <View style={styles.formSection}>
                    <Text style={styles.label}>Payment Status</Text>
                    <TouchableOpacity
                        style={styles.selectBox}
                        onPress={() => setIsStatusModalVisible(true)}
                    >
                        <Text style={styles.activeSelectText}>
                            {paymentStatus === 'pending' ? 'Unpaid' : paymentStatus === 'fully_paid' ? 'Fully Paid' : 'Partially Paid'}
                        </Text>
                        <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                {paymentStatus === 'partially_paid' && (
                    <View style={styles.formSection}>
                        <Text style={styles.label}>Payment Amount</Text>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={styles.input}
                                placeholder="0.00"
                                value={paymentAmount}
                                onChangeText={(value) => setPaymentAmount(formatNumericInput(value))}
                                keyboardType="numeric"
                            />
                            <Text style={styles.currencySuffix}>{currencyCode}</Text>
                        </View>
                        <View style={styles.calcRow}>
                            <Text style={styles.calcLabel}>Total: {currencyCode} {amount || '0'}</Text>
                            <Text
                                style={[
                                    styles.calcWarning,
                                    {
                                        color:
                                            Math.max((parseNumericInput(amount) || 0) - (parseNumericInput(paymentAmount) || 0), 0) <= 0
                                                ? Colors.success
                                                : Colors.error,
                                    },
                                ]}
                            >
                                Outstanding: {currencyCode}{' '}
                                {Math.max((parseNumericInput(amount) || 0) - (parseNumericInput(paymentAmount) || 0), 0).toLocaleString()}
                            </Text>
                        </View>
                    </View>
                )}

                <View style={styles.row}>
                    <View style={[styles.formSection, { flex: 1 }]}>
                        <Text style={styles.label}>Order Date</Text>
                        <TouchableOpacity style={styles.dateBox} onPress={() => setActiveDateField('order')}>
                            <Ionicons name="calendar-outline" size={18} color={Colors.textSecondary} />
                            <Text style={styles.dateText}>{formatDate(orderDate)}</Text>
                        </TouchableOpacity>
                    </View>
                    <View style={[styles.formSection, { flex: 1 }]}>
                        <Text style={styles.label}>Delivery Date</Text>
                        <TouchableOpacity style={styles.dateBox} onPress={() => setActiveDateField('delivery')}>
                            <Ionicons name="calendar-outline" size={18} color={Colors.textSecondary} />
                            <Text style={styles.dateText}>{formatDate(deliveryDate)}</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.formSection}>
                    <Text style={styles.label}>Select Point of Sale</Text>
                    <TouchableOpacity
                        style={styles.selectBox}
                        onPress={() => setIsPOSModalVisible(true)}
                    >
                        <View style={styles.posRow}>
                            <Ionicons name={getPOSIcon(pos) as any} size={18} color="#25D366" />
                            <Text style={styles.activeSelectText}>{getPOSName(pos)}</Text>
                        </View>
                        <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                <View style={styles.formSection}>
                    <Text style={styles.label}>Notes (Optional)</Text>
                    <TextInput
                        style={[styles.inputWrapper, { height: 100, textAlignVertical: 'top', paddingTop: 12 }]}
                        placeholder="Add some notes about this sale"
                        value={notes}
                        onChangeText={setNotes}
                        multiline
                    />
                </View>

                <View style={{ height: 40 }} />
                <PrimaryButton 
                    title="Save Sale" 
                    onPress={handleSave} 
                    loading={createSaleMutation.isPending}
                />
                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Customer Modal */}
            <Modal visible={isCustomerModalVisible} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Customer</Text>
                            <TouchableOpacity onPress={() => setIsCustomerModalVisible(false)}><Ionicons name="close" size={24} color={Colors.text} /></TouchableOpacity>
                        </View>
                        {isCustomersLoading ? (
                            <ActivityIndicator size="large" color={Colors.primary} />
                        ) : (
                            <FlatList
                                data={customers}
                                keyExtractor={item => item.id}
                                renderItem={({ item }) => (
                                    <TouchableOpacity style={styles.customerItem} onPress={() => { setCustomer(item); setIsCustomerModalVisible(false); }}>
                                        <View style={styles.customerAvatar}><Ionicons name="person" size={20} color={Colors.primary} /></View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.customerName}>{item.name}</Text>
                                            <Text style={styles.customerPhone}>{item.phone}</Text>
                                        </View>
                                    </TouchableOpacity>
                                )}
                                ListEmptyComponent={<Text style={styles.emptyText}>No customers found</Text>}
                            />
                        )}
                    </View>
                </View>
            </Modal>

            {/* Product Modal */}
            <Modal visible={isProductModalVisible} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Product</Text>
                            <TouchableOpacity onPress={() => setIsProductModalVisible(false)}><Ionicons name="close" size={24} color={Colors.text} /></TouchableOpacity>
                        </View>
                        {isProductsLoading ? (
                            <ActivityIndicator size="large" color={Colors.primary} />
                        ) : (
                            <FlatList
                                data={products}
                                keyExtractor={item => item.id}
                                renderItem={({ item }) => (
                                    <TouchableOpacity style={styles.customerItem} onPress={() => { setSelectedProduct(item); setIsProductModalVisible(false); }}>
                                        <View style={styles.customerAvatar}><Ionicons name="gift-outline" size={20} color={Colors.primary} /></View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.customerName}>{item.name}</Text>
                                            <Text style={styles.customerPhone}>{currencyCode} {item.price}</Text>
                                        </View>
                                    </TouchableOpacity>
                                )}
                                ListEmptyComponent={<Text style={styles.emptyText}>No products found</Text>}
                            />
                        )}
                    </View>
                </View>
            </Modal>

            {/* Status Modal */}
            <Modal visible={isStatusModalVisible} animationType="fade" transparent>
                <View style={styles.modalOverlayCenter}>
                    <View style={styles.modalContentSmall}>
                        <Text style={styles.modalTitleSmall}>Select Payment Status</Text>
                        {[
                            { id: 'pending', name: 'Unpaid' },
                            { id: 'fully_paid', name: 'Fully Paid' },
                            { id: 'partially_paid', name: 'Partially Paid' }
                        ].map(s => (
                            <TouchableOpacity 
                                key={s.id} 
                                style={styles.statusOption}
                                onPress={() => { setPaymentStatus(s.id); setIsStatusModalVisible(false); }}
                            >
                                <Text style={[styles.statusOptionText, paymentStatus === s.id && styles.statusOptionTextActive]}>{s.name}</Text>
                                {paymentStatus === s.id && <Ionicons name="checkmark" size={20} color={Colors.primary} />}
                            </TouchableOpacity>
                        ))}
                        <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsStatusModalVisible(false)}>
                            <Text style={styles.cancelBtnText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* POS Modal */}
            <Modal visible={isPOSModalVisible} animationType="fade" transparent>
                <View style={styles.modalOverlayCenter}>
                    <View style={styles.modalContentSmall}>
                        <Text style={styles.modalTitleSmall}>Select Point of Sale</Text>
                        <ScrollView style={{ maxHeight: 300 }}>
                            {salesChannels.map(c => (
                                <TouchableOpacity 
                                    key={c.id} 
                                    style={styles.statusOption}
                                    onPress={() => { setPos(c.id); setIsPOSModalVisible(false); }}
                                >
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                        <Ionicons name={c.icon as any} size={18} color={Colors.textSecondary} />
                                        <Text style={[styles.statusOptionText, pos === c.id && styles.statusOptionTextActive]}>{c.name}</Text>
                                    </View>
                                    {pos === c.id && <Ionicons name="checkmark" size={20} color={Colors.primary} />}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsPOSModalVisible(false)}>
                            <Text style={styles.cancelBtnText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            <SuccessModal
                visible={isSuccessModalVisible}
                createdOrderId={createdOrderId}
                onClose={() => {
                    setIsSuccessModalVisible(false);
                    setCreatedOrderId(null);
                    goBackWithFallback(router, '/analytics');
                }}
            />

            {Platform.OS === 'android' && activeDateField !== null ? (
                <DateTimePicker
                    value={activeDateField === 'order' ? orderDate : deliveryDate}
                    mode="date"
                    display="default"
                    minimumDate={activeDateField === 'delivery' ? orderDate : undefined}
                    onChange={handleDateChange}
                />
            ) : null}

            <BottomSheetModal visible={Platform.OS === 'ios' && activeDateField !== null} onClose={() => setActiveDateField(null)}>
                <View style={styles.dateSheetContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>
                            {activeDateField === 'order' ? 'Select Order Date' : 'Select Delivery Date'}
                        </Text>
                        <TouchableOpacity onPress={() => setActiveDateField(null)}>
                            <Text style={styles.doneText}>Done</Text>
                        </TouchableOpacity>
                    </View>
                    {activeDateField !== null ? (
                        <View style={styles.datePickerWrap}>
                            <DateTimePicker
                                value={activeDateField === 'order' ? orderDate : deliveryDate}
                                mode="date"
                                display="spinner"
                                minimumDate={activeDateField === 'delivery' ? orderDate : undefined}
                                onChange={handleDateChange}
                                style={styles.datePicker}
                            />
                        </View>
                    ) : null}
                </View>
            </BottomSheetModal>
        </SafeAreaView>
    );
}

// Sub-components
function SuccessModal({
    visible,
    onClose,
    createdOrderId,
}: {
    visible: boolean;
    onClose: () => void;
    createdOrderId?: string | null;
}) {
    const { width } = useWindowDimensions();
    const partyEmojiUri = getEmojiImageUri('🎉');
    const router = useRouter();

    return (
        <Modal visible={visible} transparent animationType="fade">
            <View style={styles.modalOverlay}>
                <View style={[styles.successContent, { alignSelf: 'center', width: width - 48 }]}>
                    <View style={styles.successIcon}><Ionicons name="checkmark-sharp" size={40} color={Colors.white} /></View>
                    <View style={styles.successTitleRow}>
                        <Text style={styles.successTitle}>Sale recorded successfully</Text>
                        {partyEmojiUri ? <Image source={{ uri: partyEmojiUri }} style={styles.successTitleEmoji} /> : null}
                    </View>
                    <PrimaryButton
                        title="View Order"
                        onPress={() => {
                            if (createdOrderId) {
                                router.replace(`/orders/${createdOrderId}`);
                                return;
                            }
                            router.replace('/(tabs)/orders');
                        }}
                        style={{ width: '100%' }}
                    />
                    <TouchableOpacity style={styles.successSecondaryAction} onPress={onClose}>
                        <Text style={styles.successSecondaryActionText}>Back to Sales Analytics</Text>
                    </TouchableOpacity>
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
    content: {
        flex: 1,
        padding: 24,
    },
    formSection: {
        marginBottom: 24,
    },
    label: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
        marginBottom: 12,
    },
    selectBox: {
        height: 52,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
    },
    selectText: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    activeSelectText: {
        color: Colors.text,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
    },
    input: {
        flex: 1,
        height: 52,
        fontSize: 14,
    },
    currencySuffix: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    calcRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
    },
    calcLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    calcWarning: {
        fontSize: 12,
        color: '#EF4444',
    },
    row: {
        flexDirection: 'row',
        gap: 16,
    },
    dateBox: {
        height: 52,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        gap: 8,
    },
    dateText: {
        fontSize: 14,
        color: Colors.text,
    },
    posRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalOverlayCenter: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        padding: 24,
    },
    modalContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: '80%',
    },
    modalContentSmall: {
        backgroundColor: Colors.white,
        borderRadius: 24,
        padding: 24,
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
        marginBottom: 24,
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
    modalTitleSmall: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        marginBottom: 20,
        textAlign: 'center',
    },
    customerItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#FFFFFF',
        gap: 12,
    },
    customerAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#F0F9FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    customerName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    customerPhone: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 40,
        color: Colors.textSecondary,
    },
    statusOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#FFFFFF',
    },
    statusOptionText: {
        fontSize: 14,
        color: Colors.text,
    },
    statusOptionTextActive: {
        color: Colors.primary,
        fontWeight: Typography.weights.bold,
    },
    cancelBtn: {
        marginTop: 20,
        paddingVertical: 12,
        alignItems: 'center',
    },
    cancelBtnText: {
        fontSize: 14,
        color: '#EF4444',
        fontWeight: Typography.weights.bold,
    },
    successContent: {
        backgroundColor: Colors.white,
        borderRadius: 24,
        padding: 32,
        alignItems: 'center',
        margin: 24,
    },
    successIcon: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#10B981',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    successTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        textAlign: 'center',
    },
    successTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        marginBottom: 32,
        flexWrap: 'wrap',
    },
    successTitleEmoji: {
        width: 24,
        height: 24,
    },
    successSecondaryAction: {
        marginTop: 14,
        paddingVertical: 8,
        alignItems: 'center',
    },
    successSecondaryActionText: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
    },
});
