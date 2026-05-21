import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, FlatList, Modal, Pressable, TextInput, KeyboardAvoidingView, Platform, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../../../src/theme/colors';
import { Typography } from '../../../src/theme/typography';
import { AppHeader } from '../../../src/components/AppHeader';
import { PrimaryButton } from '../../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useCustomer, useDeleteCustomer, useUpdateCustomer } from '../../../src/hooks/useCustomers';
import { useToast } from '../../../src/components/Toast';
import axios from 'axios';
import { dismissToWithFallback, goBackWithFallback } from '../../../src/utils/flow-navigation';
import { DeleteConfirmModal } from '../../../src/components/DeleteConfirmModal';
import { SkeletonDetail } from '../../../src/components/Skeleton';
import { getPaymentStatusLabel } from '../../../src/utils/payment-normalizers';
import { PhoneInput } from '../../../src/components/PhoneInput';
import { COUNTRIES, Country, DEFAULT_COUNTRY } from '../../../src/constants/countries';

export default function CustomerDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { showToast } = useToast();
    const [activeTab, setActiveTab] = useState('Profile');
    const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);
    const [isEditModalVisible, setEditModalVisible] = useState(false);

    const [editName, setEditName] = useState('');
    const [editPhone, setEditPhone] = useState('');
    const [editCountry, setEditCountry] = useState<Country>(DEFAULT_COUNTRY);
    const [editEmail, setEditEmail] = useState('');
    const [editAddress, setEditAddress] = useState('');
    const [editGender, setEditGender] = useState('Male');
    const [editStatus, setEditStatus] = useState('Active');

    const { data: responseData, isLoading } = useCustomer(id as string);
    const deleteMutation = useDeleteCustomer();
    const updateMutation = useUpdateCustomer();
    const customer = responseData?.customer;
    const sanitizedCustomerPhone = customer?.phone?.replace(/[^\d+]/g, '') || '';
    const whatsappPhone = sanitizedCustomerPhone.replace(/\D/g, '');

    React.useEffect(() => {
        if (customer) {
            const { country, phoneNumber } = splitPhoneNumber(customer.phone || '');
            setEditName(customer.name || '');
            setEditPhone(phoneNumber);
            setEditCountry(country);
            setEditEmail(customer.email || '');
            setEditAddress(customer.address || '');
            setEditGender(customer.gender || 'Male');
            setEditStatus(customer.statusLabel || 'Active');
        }
    }, [customer]);

    if (isLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Customer Details" onBack={() => dismissToWithFallback(router, '/customers', '/customers')} />
                <SkeletonDetail sections={3} />
            </SafeAreaView>
        );
    }

    if (!customer) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Customer Details" onBack={() => dismissToWithFallback(router, '/customers', '/customers')} />
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <Text>Customer not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    const measurementsList = Array.isArray(customer.measurements) ? customer.measurements : [];
    const ordersList = Array.isArray(customer.orders) ? customer.orders : [];
    const latestMeasurement = measurementsList[0] as
        | { id?: string; measurements?: Record<string, unknown>; createdAt?: string }
        | undefined;
    const measurementEntries = Object.entries(latestMeasurement?.measurements || {});

    const validateEditForm = () => {
        if (!editName.trim()) {
            return 'Customer name is required.';
        }

        if (!editPhone.trim()) {
            return 'Phone number is required.';
        }

        if (editEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail.trim())) {
            return 'Enter a valid email address.';
        }

        return null;
    };

    const buildPhoneNumberForSave = () => {
        const localNumber = editPhone.trim();
        if (!localNumber) {
            return '';
        }

        return `${editCountry.code}${localNumber}`;
    };

    const renderProfile = () => (
        <View style={styles.tabContent}>
            <Text style={styles.sectionLabel}>Contact Information</Text>
            <View style={styles.contactItem}>
                <Ionicons name="call-outline" size={20} color={Colors.textSecondary} />
                <Text style={styles.contactText}>{customer.phone || 'No phone'}</Text>
            </View>
            <View style={styles.contactItem}>
                <Ionicons name="mail-outline" size={20} color={Colors.textSecondary} />
                <Text style={styles.contactText}>{customer.email || 'No email'}</Text>
            </View>
            <View style={[styles.contactItem, { alignItems: 'flex-start' }]}>
                <Ionicons name="location-outline" size={20} color={Colors.textSecondary} />
                <Text style={[styles.contactText, { flex: 1 }]}>{customer.address || 'No address'}</Text>
            </View>

            <View style={styles.profileActions}>
                <TouchableOpacity
                    style={styles.commBtn}
                    disabled={!sanitizedCustomerPhone}
                    onPress={() => void Linking.openURL(`tel:${sanitizedCustomerPhone}`)}
                >
                    <Ionicons name="call" size={20} color={Colors.primary} />
                    <Text style={styles.commText}>Phone Call</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.commBtn, styles.waBtn]}
                    disabled={!whatsappPhone}
                    onPress={() => void Linking.openURL(`https://wa.me/${whatsappPhone}`)}
                >
                    <Ionicons name="logo-whatsapp" size={20} color={Colors.white} />
                    <Text style={[styles.commText, { color: Colors.white }]}>Whatsapp</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const formatKey = (key: string) => {
        // Handle specific common labels if needed
        if (key === 'upperBodyToKnee') return 'Upper Body To Knee';
        if (key === 'upperBodyToButtock') return 'Upper Body To Buttock';
        
        // Generic camelCase to Title Case conversion
        return key
            .replace(/([A-Z])/g, ' $1') // insert a space before all caps
            .replace(/^./, (str) => str.toUpperCase()) // capitalize the first letter
            .trim();
    };

    const renderMeasurements = () => (
        <View style={styles.tabContent}>
            {measurementEntries.length > 0 ? (
                <>
                    <View style={styles.rowBetween}>
                        <Text style={styles.sectionLabel}>Body Measurements</Text>
                        <TouchableOpacity
                            style={styles.updateBtn}
                            onPress={() => {
                                if (latestMeasurement?.id) {
                                    router.push(`/body-measurement/${latestMeasurement.id}`);
                                }
                            }}
                        >
                            <Ionicons name="create-outline" size={16} color={Colors.primary} />
                            <Text style={styles.updateText}>Update</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.measureSec}>
                        <Text style={styles.secTitle}>Latest Recorded Measurements</Text>
                        <View style={styles.grid}>
                            {measurementEntries.map(([key, value]) => (
                                <View key={key} style={styles.gridItem}>
                                    <Text style={styles.gridLabel}>{formatKey(key)}</Text>
                                    <Text style={styles.gridVal}>{String(value)}</Text>
                                </View>
                            ))}
                        </View>
                    </View>

                    <View style={styles.lastUpdated}>
                        <Ionicons name="time-outline" size={12} color={Colors.textSecondary} />
                        <Text style={styles.lastUpdatedText}>
                            Last Updated {latestMeasurement?.createdAt ? new Date(latestMeasurement.createdAt).toLocaleDateString() : 'N/A'}
                        </Text>
                    </View>
                </>
            ) : (
                <View style={styles.emptyContainer}>
                    <View style={styles.emptyIconContainer}>
                        <Ionicons name="body-outline" size={48} color={Colors.textSecondary} />
                    </View>
                    <Text style={styles.emptyTitle}>No measurements recorded</Text>
                    <Text style={styles.emptySub}>Add body measurements so you can deliver perfect fittings every time.</Text>
                    <TouchableOpacity
                        style={styles.addMeasureBtn}
                        onPress={() =>
                            router.push({
                                pathname: '/body-measurement/add-details',
                                params: {
                                    customerId: customer.id,
                                    customerName: customer.name,
                                    gender: customer.gender || 'Male',
                                    phone: customer.phone || '',
                                    email: customer.email || '',
                                    address: customer.address || '',
                                    status: customer.statusLabel,
                                },
                            })
                        }
                    >
                        <Ionicons name="add" size={20} color={Colors.white} />
                        <Text style={styles.addMeasureText}>Add Measurement</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );

    const renderOrders = () => (
        <View style={styles.tabContent}>
            <Text style={styles.sectionLabel}>Order History</Text>
            {ordersList.map((order: any) => (
                <TouchableOpacity
                    key={order.id}
                    style={styles.orderCard}
                    onPress={() => router.push(`/orders/${order.id}`)}
                >
                    <View style={styles.orderHeader}>
                        <View>
                            <Text style={styles.orderName}>{order.orderNumber || order.id}</Text>
                            <Text style={styles.orderDate}>
                                {order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString() : 'N/A'}
                            </Text>
                        </View>
                        <View style={[styles.statusBadge, order.status === 'completed' ? styles.successBadge : order.status === 'pending' ? styles.pendingBadge : styles.progressBadge]}>
                            <Text style={[styles.statusText, order.status === 'completed' ? styles.successText : order.status === 'pending' ? styles.pendingText : styles.progressText]}>
                                {order.status === 'completed' ? 'Completed' : order.status === 'in_progress' ? 'In Progress' : order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.rowBetween}>
                        <Text style={styles.orderNo}>
                            {getPaymentStatusLabel(order.paymentStatus)}
                        </Text>
                        <Text style={styles.orderPrice}>
                            {order.currency || 'NGN'} {Number(order.totalAmount || 0).toLocaleString()}
                        </Text>
                    </View>
                </TouchableOpacity>
            ))}
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader 
                title="Customer Details" 
                showEdit 
                showDelete 
                onBack={() => dismissToWithFallback(router, '/customers', '/customers')}
                onEdit={() => setEditModalVisible(true)}
                onDelete={() => setDeleteModalVisible(true)}
            />

            <View style={styles.profileHeader}>
                <View style={styles.avatarLarge}>
                    <Ionicons name="person" size={32} color={Colors.primary} />
                </View>
                <Text style={styles.custName}>{customer.name}</Text>
                <View style={styles.metaRow}>
                    <Text style={styles.metaText}>{customer.gender || 'N/A'}</Text>
                    <View style={styles.dot} />
                    <Text style={styles.metaText}>Added on: {customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : 'N/A'}</Text>
                </View>
                <View style={[styles.activeTag, { backgroundColor: customer.status === 'active' ? '#F0FDF4' : '#FFFFFF' }]}>
                    <Text style={[styles.activeText, { color: customer.status === 'active' ? '#16A34A' : Colors.textSecondary }]}>{customer.statusLabel || 'Unknown'}</Text>
                </View>
            </View>

            <View style={styles.tabs}>
                {['Profile', 'Measurement', 'Orders'].map(t => (
                    <TouchableOpacity
                        key={t}
                        style={[styles.tab, activeTab === t && styles.tabActive]}
                        onPress={() => setActiveTab(t)}
                    >
                        <Text style={[styles.tabText, activeTab === t && styles.tabTextActive]}>{t}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <ScrollView>
                {activeTab === 'Profile' && renderProfile()}
                {activeTab === 'Measurement' && renderMeasurements()}
                {activeTab === 'Orders' && renderOrders()}
            </ScrollView>

            <DeleteConfirmModal
                visible={isDeleteModalVisible}
                onClose={() => setDeleteModalVisible(false)}
                title="Delete Customer"
                message={`Are you sure you want to delete ${customer.name}? All their data and order history will be permanently removed.`}
                isDeleting={deleteMutation.isPending}
                onConfirm={async () => {
                    try {
                        await deleteMutation.mutateAsync(id as string);
                        setDeleteModalVisible(false);
                        showToast({
                            message: 'Customer deleted successfully.',
                            type: 'success',
                        });
                        goBackWithFallback(router, '/customers');
                    } catch (error) {
                        const message =
                            axios.isAxiosError(error) && error.response?.data?.message
                                ? error.response.data.message
                                : 'Failed to delete customer.';
                        showToast({
                            message,
                            type: 'error',
                        });
                    }
                }}
            />

            <Modal
                visible={isEditModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setEditModalVisible(false)}
            >
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                    <View style={{ backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                            <Text style={{ fontSize: 18, fontWeight: Typography.weights.bold }}>Edit Customer</Text>
                            <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>
                        
                        <ScrollView showsVerticalScrollIndicator={false}>
                            <Text style={styles.label}>Name</Text>
                            <TextInput style={styles.input} value={editName} onChangeText={setEditName} placeholder="Customer Name" />
                            
                            <PhoneInput
                                label="Phone"
                                phoneNumber={editPhone}
                                onPhoneNumberChange={setEditPhone}
                                selectedCountry={editCountry}
                                onCountryChange={setEditCountry}
                            />
                            
                            <Text style={styles.label}>Email</Text>
                            <TextInput style={styles.input} value={editEmail} onChangeText={(value) => setEditEmail(value.toLowerCase())} placeholder="Email" keyboardType="email-address" autoCapitalize="none" />

                            <Text style={styles.label}>Status</Text>
                            <View style={styles.statusOptionRow}>
                                {[
                                    { value: 'New', label: 'New' },
                                    { value: 'Active', label: 'Active' },
                                    { value: 'VIP', label: 'VIP' },
                                ].map((option) => (
                                    <TouchableOpacity
                                        key={option.value}
                                        style={[styles.statusOptionChip, editStatus === option.value && styles.statusOptionChipActive]}
                                        onPress={() => setEditStatus(option.value)}
                                    >
                                        <Text style={[styles.statusOptionChipText, editStatus === option.value && styles.statusOptionChipTextActive]}>
                                            {option.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                            
                            <Text style={styles.label}>Address</Text>
                            <TextInput style={[styles.input, { height: 80, paddingTop: 12 }]} value={editAddress} onChangeText={setEditAddress} placeholder="Address" multiline />
                            
                            <PrimaryButton 
                                title={updateMutation.isPending ? "Saving..." : "Save Changes"}
                                onPress={async () => {
                                    const validationError = validateEditForm();

                                    if (validationError) {
                                        showToast({
                                            message: validationError,
                                            type: 'error',
                                        });
                                        return;
                                    }

                                    try {
                                        await updateMutation.mutateAsync({
                                            id: id as string,
                                            data: {
                                                name: editName.trim(),
                                                phone: buildPhoneNumberForSave(),
                                                email: editEmail.trim().toLowerCase() || undefined,
                                                address: editAddress.trim() || undefined,
                                                gender: editGender,
                                                status: editStatus.toLowerCase(),
                                            }
                                        });
                                        setEditModalVisible(false);
                                        showToast({
                                            message: 'Customer updated successfully.',
                                            type: 'success',
                                        });
                                    } catch (error) {
                                        const message =
                                            axios.isAxiosError(error) && error.response?.data?.message
                                                ? error.response.data.message
                                                : 'Failed to update customer.';
                                        showToast({
                                            message,
                                            type: 'error',
                                        });
                                    }
                                }}
                                disabled={updateMutation.isPending}
                                style={{ marginTop: 24, marginBottom: 40 }}
                            />
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </SafeAreaView>
    );
}

function splitPhoneNumber(rawPhone: string) {
    const normalizedPhone = rawPhone.replace(/\s+/g, '');
    const matchedCountry = [...COUNTRIES]
        .sort((left, right) => right.code.length - left.code.length)
        .find((country) => normalizedPhone.startsWith(country.code));

    if (!matchedCountry) {
        return {
            country: DEFAULT_COUNTRY,
            phoneNumber: normalizedPhone.replace(/\D/g, ''),
        };
    }

    return {
        country: matchedCountry,
        phoneNumber: normalizedPhone.slice(matchedCountry.code.length).replace(/\D/g, ''),
    };
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    profileHeader: {
        alignItems: 'center',
        paddingVertical: 24,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    avatarLarge: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#F1FAFE',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    custName: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    metaText: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    dot: {
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: Colors.textSecondary,
    },
    activeTag: {
        paddingVertical: 2,
        paddingHorizontal: 12,
        borderRadius: 4,
        backgroundColor: '#F0FDF4',
    },
    activeText: {
        fontSize: 10,
        fontWeight: Typography.weights.bold,
        color: '#16A34A',
    },
    tabs: {
        flexDirection: 'row',
        paddingHorizontal: 24,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    tab: {
        flex: 1,
        paddingVertical: 14,
        alignItems: 'center',
    },
    tabActive: {
        borderBottomWidth: 2,
        borderBottomColor: Colors.gold,
    },
    tabText: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    tabTextActive: {
        color: Colors.gold,
        fontWeight: Typography.weights.bold,
    },
    tabContent: {
        padding: 24,
    },
    sectionLabel: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        marginBottom: 16,
    },
    contactItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
    },
    contactText: {
        fontSize: 14,
        color: Colors.text,
    },
    profileActions: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 24,
    },
    commBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 52,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.primary,
    },
    waBtn: {
        backgroundColor: '#16A34A',
        borderColor: '#16A34A',
    },
    commText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    rowBetween: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    updateBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    updateText: {
        fontSize: 12,
        color: Colors.primary,
        fontWeight: Typography.weights.bold,
    },
    measureSec: {
        marginBottom: 24,
    },
    secTitle: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        marginBottom: 12,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    gridItem: {
        width: '48%',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: '#FDFDFD',
    },
    gridLabel: {
        fontSize: 10,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    gridVal: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    lastUpdated: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 8,
    },
    lastUpdatedText: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    orderCard: {
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 16,
    },
    orderHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    orderName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    orderDate: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    statusBadge: {
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 8,
    },
    pendingBadge: { backgroundColor: '#FFF7ED' },
    progressBadge: { backgroundColor: '#F0F9FF' },
    successBadge: { backgroundColor: '#F0FDF4' },
    statusText: { fontSize: 10, fontWeight: Typography.weights.bold },
    pendingText: { color: '#EA580C' },
    progressText: { color: '#0284C7' },
    successText: { color: '#16A34A' },
    orderNo: { fontSize: 12, color: Colors.textSecondary },
    orderPrice: { fontSize: 14, fontWeight: Typography.weights.bold, color: Colors.text },
    // Empty State
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    emptyIconContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    emptyTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 8,
    },
    emptySub: {
        fontSize: 12,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 18,
        paddingHorizontal: 40,
        marginBottom: 24,
    },
    addMeasureBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: Colors.primary,
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 12,
    },
    addMeasureText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.white,
    },
    label: {
        fontSize: 14,
        color: "#1C1917",
        fontWeight: "500",
        marginBottom: 8,
        marginTop: 16,
    },
    input: {
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 14,
        color: Colors.text,
    },
    statusOptionRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 4,
    },
    statusOptionChip: {
        flex: 1,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingVertical: 12,
        alignItems: 'center',
        backgroundColor: Colors.white,
    },
    statusOptionChipActive: {
        borderColor: Colors.gold,
        backgroundColor: '#FEFCE8',
    },
    statusOptionChipText: {
        fontSize: 13,
        color: Colors.textSecondary,
        fontWeight: Typography.weights.medium,
    },
    statusOptionChipTextActive: {
        color: Colors.gold,
        fontWeight: Typography.weights.bold,
    }
});
