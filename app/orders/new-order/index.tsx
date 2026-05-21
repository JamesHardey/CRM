import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { Colors } from '../../../src/theme/colors';
import { Typography } from '../../../src/theme/typography';
import { AppHeader } from '../../../src/components/AppHeader';
import { PrimaryButton } from '../../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useCustomers } from '../../../src/hooks/useCustomers';
import { useOrderStore } from '../../../src/stores/order.store';
import { CustomerItem } from '../../../src/types/domain.types';
import { getCustomerRouteParams, getStringParam, ORDER_FLOW_ROUTES } from '../../../src/utils/flow-navigation';
import { SearchField } from '../../../src/components/SearchField';

function CustomerProfileIcon() {
    return (
        <Svg width="16" height="20" viewBox="0 0 16 20" fill="none">
            <Path
                d="M8 0C6.93913 0 5.92172 0.421427 5.17157 1.17157C4.42143 1.92172 4 2.93913 4 4C4 5.06087 4.42143 6.07828 5.17157 6.82843C5.92172 7.57857 6.93913 8 8 8C9.06087 8 10.0783 7.57857 10.8284 6.82843C11.5786 6.07828 12 5.06087 12 4C12 2.93913 11.5786 1.92172 10.8284 1.17157C10.0783 0.421427 9.06087 0 8 0ZM13 10H3C2.20435 10 1.44129 10.3161 0.87868 10.8787C0.316071 11.4413 0 12.2044 0 13C0 15.232 0.918 17.02 2.424 18.23C3.906 19.42 5.894 20 8 20C10.106 20 12.094 19.42 13.576 18.23C15.08 17.02 16 15.232 16 13C16 12.2044 15.6839 11.4413 15.1213 10.8787C14.5587 10.3161 13.7956 10 13 10Z"
                fill="#0D96D4"
            />
        </Svg>
    );
}

export default function SelectCustomerScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const { customer, setCustomer, setMeasurementType, setSelectedMeasurement, reset } = useOrderStore();
    const shouldResumeDraft = getStringParam(params.resume) === '1';

    useEffect(() => {
        if (!shouldResumeDraft) {
            reset();
        }
        return () => reset();
    }, [reset, shouldResumeDraft]);

    const { data: responseData, isLoading } = useCustomers({
        limit: '10',
        page: String(page),
        ...(searchQuery ? { search: searchQuery } : {}),
    });
    const customers = responseData?.data?.customers || [];
    const totalCustomers = responseData?.data?.pagination?.total ?? responseData?.data?.pagination?.globalTotal ?? customers.length;
    const hasNextPage = Boolean(responseData?.data?.pagination?.hasNextPage) || customers.length === 10;
    const hasPreviousPage = page > 1;
    const shouldShowPagination = totalCustomers >= 10;

    const handleSearchChange = (value: string) => {
        setSearchQuery(value);
        setPage(1);
    };

    const handleCreateCustomer = () => {
        router.push({
            pathname: '/customers/new',
            params: {
                flow: 'order',
                returnTo: ORDER_FLOW_ROUTES.entry,
                nextStep: ORDER_FLOW_ROUTES.products,
            },
        });
    };

    const renderItem = ({ item }: { item: CustomerItem }) => {
        const isSelected = customer?.id === item.id;
        const phone = item.phone || item.email || 'N/A';
        const hasMeasurements = Array.isArray(item.measurements) && item.measurements.length > 0;
        return (
            <TouchableOpacity
                style={[styles.customerCard, isSelected && styles.selectedCard]}
                onPress={() => {
                    setCustomer(item);
                    setMeasurementType(hasMeasurements ? 'saved' : 'new');
                    setSelectedMeasurement({ id: null, measurements: {} });
                }}
            >
                    <View style={styles.customerInfo}>
                        <View style={styles.avatar}>
                            <CustomerProfileIcon />
                        </View>
                        <View>
                            <Text style={styles.customerName}>{item.name}</Text>
                            <Text style={styles.customerPhone}>{phone}</Text>
                        </View>
                    </View>
                {isSelected && (
                    <Ionicons name="checkmark-circle" size={22} color="#0D96D4" />
                )}
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader
                title="New Order"
                onBack={() => {
                    reset();
                    router.replace(ORDER_FLOW_ROUTES.exit);
                }}
            />

            <View style={styles.content}>
                <Text style={styles.label}>Select Customer</Text>

                <TouchableOpacity
                    style={styles.addNewCard}
                    onPress={handleCreateCustomer}
                    activeOpacity={0.82}
                >
                    <View style={styles.addNewContent}>
                        <View style={styles.addNewIconWrap}>
                            <Ionicons name="person-add-outline" size={18} color={Colors.primary} />
                        </View>
                        <Text style={styles.addNewText}>Create customer</Text>
                    </View>
                    <View style={styles.addNewArrowWrap}>
                        <Ionicons name="arrow-forward" size={18} color={Colors.white} />
                    </View>
                </TouchableOpacity>

                <View style={styles.divider} />

                <Text style={styles.label}>Existing Customers</Text>
                <SearchField
                    containerStyle={styles.searchContainer}
                    placeholder="Search by customer name or number"
                    value={searchQuery}
                    onChangeText={handleSearchChange}
                />

                <FlatList
                    data={customers}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                />

                {shouldShowPagination && (
                    <View style={styles.paginationRow}>
                        <TouchableOpacity
                            style={[styles.paginationButton, !hasPreviousPage && styles.paginationButtonDisabled]}
                            onPress={() => setPage((current) => Math.max(1, current - 1))}
                            disabled={!hasPreviousPage}
                        >
                            <Text style={[styles.paginationButtonText, !hasPreviousPage && styles.paginationButtonTextDisabled]}>
                                Previous
                            </Text>
                        </TouchableOpacity>
                        <Text style={styles.paginationText}>Page {page}</Text>
                        <TouchableOpacity
                            style={[styles.paginationButton, !hasNextPage && styles.paginationButtonDisabled]}
                            onPress={() => setPage((current) => current + 1)}
                            disabled={!hasNextPage}
                        >
                            <Text style={[styles.paginationButtonText, !hasNextPage && styles.paginationButtonTextDisabled]}>
                                Next
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            <View style={styles.footer}>
                <PrimaryButton
                    title="Continue"
                    onPress={() =>
                        router.push({
                            pathname: ORDER_FLOW_ROUTES.products,
                            params: getCustomerRouteParams(customer),
                        })
                    }
                    disabled={!customer}
                />
            </View>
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
    label: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
        marginBottom: 12,
    },
    addNewCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        backgroundColor: '#F1FAFE',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#B9E6FE',
        marginBottom: 24,
    },
    addNewContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flex: 1,
        marginRight: 12,
    },
    addNewIconWrap: {
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: '#D6EEF9',
    },
    addNewText: {
        fontSize: 15,
        color: Colors.text,
        fontWeight: Typography.weights.bold,
    },
    addNewArrowWrap: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.primary,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.border,
        marginBottom: 24,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        borderRadius: 12,
        paddingLeft: 16,
        height: 56,
        borderWidth: 1.5,
        borderColor: Colors.border,
        marginBottom: 24,
    },
    searchInput: {
        flex: 1,
        marginLeft: 8,
        fontSize: 14,
        color: Colors.text,
    },
    paginationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 16,
        gap: 12,
    },
    paginationButton: {
        minWidth: 90,
        height: 40,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.white,
    },
    paginationButtonDisabled: {
        backgroundColor: '#FFFFFF',
        borderColor: '#E5E7EB',
    },
    paginationButtonText: {
        fontSize: 13,
        color: Colors.text,
        fontWeight: Typography.weights.medium,
    },
    paginationButtonTextDisabled: {
        color: Colors.textSecondary,
    },
    paginationText: {
        fontSize: 13,
        color: Colors.textSecondary,
        fontWeight: Typography.weights.medium,
    },
    listContent: {
        gap: 12,
        paddingBottom: 20,
    },
    customerCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        backgroundColor: Colors.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    selectedCard: {
        backgroundColor: '#F1FAFE',
        borderColor: '#0D96D4',
    },
    customerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F1FAFE',
        alignItems: 'center',
        justifyContent: 'center',
    },
    customerName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 2,
    },
    customerPhone: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    footer: {
        padding: 24,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
});
