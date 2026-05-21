import React, { useMemo, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Modal,
    KeyboardAvoidingView,
    Platform,
    TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { useCustomers } from '../../src/hooks/useCustomers';
import { CustomerItem } from '../../src/types/domain.types';
import { useToast } from '../../src/components/Toast';
import { SkeletonList } from '../../src/components/Skeleton';
import { SearchField } from '../../src/components/SearchField';

type DraftCustomer = {
    name: string;
    phone: string;
    email: string;
    gender: 'Male' | 'Female';
    address: string;
    status: 'New' | 'Active' | 'VIP';
};

const EMPTY_DRAFT: DraftCustomer = {
    name: '',
    phone: '',
    email: '',
    gender: 'Male',
    address: '',
    status: 'New',
};

export default function SelectCustomerScreen() {
    const router = useRouter();
    const { showToast } = useToast();
    const [search, setSearch] = useState('');
    const [isAddModalVisible, setAddModalVisible] = useState(false);
    const [draftCustomer, setDraftCustomer] = useState<DraftCustomer>(EMPTY_DRAFT);

    const { data, isLoading, refetch } = useCustomers(
        search.trim() ? { search: search.trim() } : undefined
    );
    const customers = data?.data?.customers || [];

    const filteredCustomers = useMemo(() => {
        if (!search.trim()) {
            return customers;
        }

        const term = search.trim().toLowerCase();

        return customers.filter((customer) =>
            [customer.name, customer.phone, customer.email]
                .filter(Boolean)
                .some((value) => value.toLowerCase().includes(term))
        );
    }, [customers, search]);

    const handleSelectExistingCustomer = (customer: CustomerItem) => {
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
        });
    };

    const resetDraft = () => {
        setDraftCustomer(EMPTY_DRAFT);
        setAddModalVisible(false);
    };

    const validateDraftCustomer = () => {
        if (!draftCustomer.name.trim()) {
            return 'Customer name is required.';
        }

        if (!draftCustomer.phone.trim()) {
            return 'Phone number is required.';
        }

        if (draftCustomer.phone.replace(/\D/g, '').length < 10) {
            return 'Enter a valid phone number.';
        }

        if (
            draftCustomer.email.trim() &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draftCustomer.email.trim())
        ) {
            return 'Enter a valid email address.';
        }

        return null;
    };

    const handleContinueWithDraftCustomer = () => {
        const validationError = validateDraftCustomer();

        if (validationError) {
            showToast({
                message: validationError,
                type: 'error',
            });
            return;
        }

        const params = {
            customerName: draftCustomer.name.trim(),
            gender: draftCustomer.gender,
            phone: draftCustomer.phone.trim(),
            email: draftCustomer.email.trim().toLowerCase(),
            address: draftCustomer.address.trim(),
            status: draftCustomer.status,
        };

        resetDraft();
        router.push({
            pathname: '/body-measurement/add-details',
            params,
        });
    };

    const renderCustomerItem = (customer: CustomerItem) => (
        <TouchableOpacity
            key={customer.id}
            style={styles.customerItem}
            onPress={() => handleSelectExistingCustomer(customer)}
        >
            <View style={styles.customerLeft}>
                <View style={styles.avatar}>
                    <Ionicons name="person" size={20} color={Colors.primary} />
                </View>
                <View style={styles.customerMeta}>
                    <Text style={styles.customerName}>{customer.name}</Text>
                    <Text style={styles.customerSubtext}>
                        {customer.phone || customer.email || 'No contact info'} - {customer.gender || 'N/A'}
                    </Text>
                </View>
            </View>
            <View style={styles.customerRight}>
                <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>{customer.statusLabel}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={Colors.border} />
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Select Customer" />

            <View style={styles.searchContainer}>
                <SearchField
                    containerStyle={styles.searchBar}
                    iconName="search-outline"
                    placeholder="Search customers"
                    value={search}
                    onChangeText={setSearch}
                />
                <TouchableOpacity style={styles.addBtn} onPress={() => setAddModalVisible(true)}>
                    <Ionicons name="add" size={24} color={Colors.white} />
                </TouchableOpacity>
            </View>

            {isLoading ? (
                <SkeletonList count={6} withAvatar />
            ) : (
                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                >
                    <Text style={styles.sectionTitle}>Existing Customers</Text>

                    {filteredCustomers.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <View style={styles.emptyIconCircle}>
                                <Ionicons name="people-outline" size={60} color={Colors.border} />
                            </View>
                            <Text style={styles.emptyTitle}>
                                {search.trim() ? 'No matching customers' : 'No customers yet'}
                            </Text>
                            <Text style={styles.emptySubtitle}>
                                {search.trim()
                                    ? 'Try another search term or add a new customer for this measurement.'
                                    : 'Start by adding your first customer so you can store measurements and keep future orders connected.'}
                            </Text>
                            <PrimaryButton
                                title="+ Add Customer"
                                onPress={() => setAddModalVisible(true)}
                                style={styles.addCustomerBtn}
                            />
                            {!search.trim() ? null : (
                                <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
                                    <Text style={styles.retryText}>Refresh customer list</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    ) : (
                        filteredCustomers.map(renderCustomerItem)
                    )}
                </ScrollView>
            )}

            <Modal
                visible={isAddModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={resetDraft}
            >
                <View style={styles.modalOverlay}>
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={styles.modalContent}
                    >
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Add Customer</Text>
                            <TouchableOpacity onPress={resetDraft}>
                                <Ionicons name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalForm} keyboardShouldPersistTaps="handled">
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Customer name*</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter customer name"
                                    value={draftCustomer.name}
                                    onChangeText={(value) =>
                                        setDraftCustomer((current) => ({ ...current, name: value }))
                                    }
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Phone number*</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="+234 801 234 5678"
                                    keyboardType="phone-pad"
                                    value={draftCustomer.phone}
                                    onChangeText={(value) =>
                                        setDraftCustomer((current) => ({ ...current, phone: value }))
                                    }
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Email</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter email"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    value={draftCustomer.email}
                                    onChangeText={(value) =>
                                        setDraftCustomer((current) => ({
                                            ...current,
                                            email: value.toLowerCase(),
                                        }))
                                    }
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Gender*</Text>
                                <View style={styles.genderContainer}>
                                    {(['Male', 'Female'] as const).map((option) => (
                                        <TouchableOpacity
                                            key={option}
                                            style={[
                                                styles.genderOption,
                                                draftCustomer.gender === option && styles.genderActive,
                                            ]}
                                            onPress={() =>
                                                setDraftCustomer((current) => ({
                                                    ...current,
                                                    gender: option,
                                                }))
                                            }
                                        >
                                            <Text
                                                style={[
                                                    styles.genderText,
                                                    draftCustomer.gender === option && styles.genderTextActive,
                                                ]}
                                            >
                                                {option}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Address</Text>
                                <TextInput
                                    style={[styles.input, styles.addressInput]}
                                    placeholder="Enter address"
                                    multiline
                                    value={draftCustomer.address}
                                    onChangeText={(value) =>
                                        setDraftCustomer((current) => ({ ...current, address: value }))
                                    }
                                />
                            </View>
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <PrimaryButton
                                title="Continue to Measurements"
                                onPress={handleContinueWithDraftCustomer}
                            />
                        </View>
                    </KeyboardAvoidingView>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    searchContainer: {
        flexDirection: 'row',
        paddingHorizontal: 24,
        paddingVertical: 16,
        gap: 12,
        alignItems: 'center',
    },
    searchBar: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 25,
        paddingHorizontal: 16,
        height: 48,
        gap: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: Colors.text,
    },
    addBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        paddingHorizontal: 24,
        paddingBottom: 40,
        gap: 12,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        marginBottom: 8,
    },
    emptyContainer: {
        paddingVertical: 40,
        alignItems: 'center',
    },
    emptyIconCircle: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 12,
    },
    emptySubtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 21,
        marginBottom: 24,
    },
    addCustomerBtn: {
        width: '100%',
    },
    retryButton: {
        marginTop: 16,
    },
    retryText: {
        fontSize: 13,
        color: Colors.primary,
        fontWeight: Typography.weights.medium,
    },
    customerItem: {
        padding: 16,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.white,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    customerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#F5F3FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    customerMeta: {
        marginLeft: 12,
        flex: 1,
    },
    customerName: {
        fontSize: 15,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    customerSubtext: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    customerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginLeft: 12,
    },
    statusBadge: {
        backgroundColor: '#EEF2FF',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
    },
    statusText: {
        fontSize: 10,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
        textTransform: 'uppercase',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.35)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        maxHeight: '92%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: 24,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    modalForm: {
        paddingHorizontal: 24,
        paddingTop: 20,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: Typography.weights.semibold,
        color: Colors.text,
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 14,
        paddingHorizontal: 16,
        height: 52,
        fontSize: 14,
        color: Colors.text,
        backgroundColor: '#FFFFFF',
    },
    addressInput: {
        height: 96,
        paddingTop: 14,
        textAlignVertical: 'top',
    },
    genderContainer: {
        flexDirection: 'row',
        gap: 12,
    },
    genderOption: {
        flex: 1,
        height: 48,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: Colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.white,
    },
    genderActive: {
        backgroundColor: '#FFF7E6',
        borderColor: Colors.primary,
    },
    genderText: {
        fontSize: 14,
        color: Colors.textSecondary,
        fontWeight: Typography.weights.medium,
    },
    genderTextActive: {
        color: Colors.primary,
        fontWeight: Typography.weights.bold,
    },
    modalFooter: {
        paddingHorizontal: 24,
        paddingTop: 12,
        paddingBottom: 32,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
});
