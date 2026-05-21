import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { Ionicons } from '@expo/vector-icons';
import { useCustomers } from '../../src/hooks/useCustomers';
import { useInvoiceStore } from '../../src/stores/invoice.store';
import { CustomerItem } from '../../src/types/domain.types';
import { getStringParam, goBackWithFallback, INVOICE_FLOW_ROUTES } from '../../src/utils/flow-navigation';
import { SkeletonList } from '../../src/components/Skeleton';
import { SearchField } from '../../src/components/SearchField';

export default function SelectCustomerScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { setCustomer, setMeasurements, setMeasurementUnit } = useInvoiceStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const returnTo = getStringParam(params.returnTo) || INVOICE_FLOW_ROUTES.products;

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

    const getInitials = (name: string) => {
        if (!name) return '??';
        const parts = name.split(' ');
        if (parts.length > 1) {
            return (parts[0][0] + parts[1][0]).toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    const renderItem = ({ item }: { item: CustomerItem }) => (
        <TouchableOpacity 
            style={styles.customerCard} 
            onPress={() => {
                setCustomer(item);
                
                // Populate store with latest measurement if available
                if (Array.isArray(item.measurements) && item.measurements.length > 0) {
                    const latest = item.measurements[0] as any;
                    // Ensure measurements are stringified for consistent state
                    const stringified = Object.entries(latest.measurements || {}).reduce(
                        (acc, [key, val]) => ({ ...acc, [key]: String(val) }),
                        {}
                    );
                    setMeasurements(stringified);
                    setMeasurementUnit(latest.unit === 'cm' ? 'cm' : 'inch');
                } else {
                    setMeasurements({});
                    setMeasurementUnit('inch');
                }

                router.push({
                    pathname: INVOICE_FLOW_ROUTES.customer,
                    params: { returnTo },
                });
            }}
        >
            <View style={[styles.avatar, { backgroundColor: '#F1FAFE' }]}>
                <Text style={[styles.avatarText, { color: '#0D96D4' }]}>{getInitials(item.name)}</Text>
            </View>
            <View style={styles.customerInfo}>
                <Text style={styles.customerName}>{item.name}</Text>
                <Text style={styles.customerEmail}>{item.email || item.phone}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader
                title="Select Customer"
                onBack={() => goBackWithFallback(router, returnTo)}
            />

            <View style={styles.content}>
                <SearchField
                    containerStyle={styles.searchContainer}
                    placeholder="Search by customer name or number"
                    value={searchQuery}
                    onChangeText={handleSearchChange}
                />

                <Text style={styles.sectionTitle}>Select customers</Text>

                {isLoading ? (
                    <SkeletonList count={5} withAvatar={true} padded={false} />
                ) : (
                    <FlatList
                        data={customers}
                        renderItem={renderItem}
                        keyExtractor={item => item.id}
                        contentContainerStyle={styles.listContent}
                        ListEmptyComponent={
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyText}>No customers found.</Text>
                            </View>
                        }
                    />
                )}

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

                <TouchableOpacity style={styles.fab} onPress={() => router.push('/customers/new')}>
                    <Ionicons name="add" size={32} color={Colors.white} />
                </TouchableOpacity>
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
    searchContainer: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
        marginBottom: 16,
    },
    listContent: {
        gap: 16,
        paddingBottom: 100,
    },
    loadingState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyState: {
        paddingVertical: 40,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    customerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: Colors.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    paginationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginTop: 16,
    },
    paginationButton: {
        minWidth: 90,
        height: 40,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.white,
        alignItems: 'center',
        justifyContent: 'center',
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
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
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
    customerEmail: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    fab: {
        position: 'absolute',
        bottom: 24,
        right: 24,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 4,
    }
});
