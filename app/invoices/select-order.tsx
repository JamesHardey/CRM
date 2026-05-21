import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { Ionicons } from '@expo/vector-icons';
import { useOrders } from '../../src/hooks/useOrders';
import { useInvoiceStore } from '../../src/stores/invoice.store';
import { SkeletonList } from '../../src/components/Skeleton';
import { SearchField } from '../../src/components/SearchField';
import { formatCurrencyAmount } from '../../src/utils/currency';
import { getInvoiceStatusLabel } from '../../src/utils/invoice';

export default function SelectOrderScreen() {
    const router = useRouter();
    const {
        setOrder,
        setCustomer,
        setItems,
        setShipping,
        setVAT,
        setPaymentStatus,
        setNotes,
        setAdvancePayment,
        setCurrency,
    } = useInvoiceStore();
    const [searchQuery, setSearchQuery] = useState('');
    const { data, isLoading } = useOrders(searchQuery ? { search: searchQuery } : undefined);
    const payload = data?.data || data;
    const orders = payload?.orders || [];

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'Pending': return { bg: '#FFF7ED', text: '#EA580C' };
            case 'In Progress': return { bg: '#F0F9FF', text: '#0284C7' };
            case 'Ready': return { bg: '#F0FDF4', text: '#16A34A' };
            default: return { bg: '#FFFFFF', text: '#4B5563' };
        }
    };

    const renderItem = ({ item }: { item: any }) => {
        const statusStyle = getStatusStyle(item.status || 'Pending');
        const totalAmount = Number(item.totalAmount || 0);
        const outstanding = Math.max(
            0,
            totalAmount - Number(item.amountPaid || item.advancePayment || 0),
        );
        return (
            <TouchableOpacity
                style={styles.card}
                onPress={() => {
                    setOrder(item);
                    if (item.customer) {
                        setCustomer(item.customer);
                    }
                    setItems(
                        Array.isArray(item.items)
                            ? item.items.map((orderItem: any) => ({
                                id: String(orderItem.id || Math.random()),
                                productId: orderItem.productId || orderItem.product?.id,
                                name: orderItem.product?.name || orderItem.name || 'Product',
                                desc: orderItem.description || orderItem.product?.description || '',
                                qty: Number(orderItem.quantity || 1),
                                amount: Number(orderItem.unitPrice || orderItem.price || 0),
                            }))
                            : [],
                    );
                    setShipping(Number(item.shippingCost || 0));
                    setVAT(Number(item.taxRate || 0));
                    setAdvancePayment(Number(item.advancePayment || item.amountPaid || 0));
                    setCurrency(item.currency || 'NGN');
                    setPaymentStatus(item.paymentStatus || 'Unpaid');
                    setNotes(item.notes || '');
                    router.push({
                        pathname: '/invoices/customer-details',
                        params: { returnTo: '/invoices/select-order' },
                    });
                }}
            >
                <View style={styles.cardHeader}>
                    <View>
                        <Text style={styles.orderNumber}>{item.orderNumber}</Text>
                        <Text style={styles.customerName}>{item.customer?.name || item.customerName || 'Unknown Customer'}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                        <Text style={[styles.statusText, { color: statusStyle.text }]}>{item.status}</Text>
                    </View>
                </View>
                <View style={[styles.row, { marginTop: 16 }]}>
                    <View>
                        <Text style={styles.amountLabel}>Total Amount</Text>
                        <Text style={styles.amountVal}>{formatCurrencyAmount(totalAmount, item.currency || 'NGN')}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.amountLabel}>Outstanding</Text>
                        <Text style={[styles.amountVal, { color: outstanding <= 0.01 ? Colors.success : Colors.error }]}>{formatCurrencyAmount(outstanding, item.currency || 'NGN')}</Text>
                    </View>
                </View>
                <Text style={styles.dateText}>
                    Due Date: {item.deliveryDate ? new Date(item.deliveryDate).toLocaleDateString() : 'N/A'} • {getInvoiceStatusLabel(item.paymentStatus)}
                </Text>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Choose an order" />

            <View style={styles.content}>
                <SearchField
                    containerStyle={styles.searchContainer}
                    placeholder="Search by order number"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />

                <Text style={styles.sectionTitle}>Existing order</Text>

                {isLoading ? (
                    <SkeletonList count={5} padded={false} />
                ) : (
                    <FlatList
                        data={orders}
                        renderItem={renderItem}
                        keyExtractor={item => item.id}
                        contentContainerStyle={styles.listContent}
                        ListEmptyComponent={
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyText}>No orders found.</Text>
                            </View>
                        }
                    />
                )}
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
    card: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        padding: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    orderNumber: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    customerName: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    statusBadge: {
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 10,
        fontWeight: Typography.weights.bold,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    amountLabel: {
        fontSize: 10,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    amountVal: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    dateText: {
        fontSize: 10,
        color: Colors.textSecondary,
        marginTop: 12,
        textAlign: 'right',
    }
});
