import React, { useMemo, useRef, useState } from 'react';
import { Animated, View, Text, StyleSheet, TouchableOpacity, FlatList, RefreshControl, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { Ionicons } from '@expo/vector-icons';
import { useOrders } from '../../src/hooks/useOrders';
import { getCurrencySymbol } from '../../src/utils/currency';
import { FAB } from '../../src/components/FAB';
import { SkeletonList } from '../../src/components/Skeleton';
import { SearchField } from '../../src/components/SearchField';

export default function OrdersScreen() {
    const router = useRouter();
    const [activeFilter, setActiveFilter] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const fabScale = useRef(new Animated.Value(1)).current;
    const trimmedSearchQuery = searchQuery.trim();

    const { data: responseData, isLoading, refetch, isRefetching } = useOrders(
        trimmedSearchQuery ? { search: trimmedSearchQuery } : undefined,
    );
    const fetchedOrders = responseData?.orders || [];

    const rawOrders = useMemo(() => {
        let nextOrders = fetchedOrders;

        if (trimmedSearchQuery) {
            const normalizedQuery = trimmedSearchQuery.toLowerCase();
            nextOrders = nextOrders.filter((order: any) =>
                (order.orderNumber && order.orderNumber.toLowerCase().includes(normalizedQuery)) ||
                (order.customer?.name && order.customer.name.toLowerCase().includes(normalizedQuery)),
            );
        }

        if (activeFilter !== 'All') {
            nextOrders = nextOrders.filter((order: any) => order.statusLabel === activeFilter);
        }

        return nextOrders;
    }, [activeFilter, fetchedOrders, trimmedSearchQuery]);

    const filters = ['All', 'Pending', 'In Progress', 'Completed', 'Delivered', 'Cancelled'];
    const showCenteredCreateCta =
        !isLoading &&
        rawOrders.length === 0 &&
        !trimmedSearchQuery &&
        activeFilter === 'All';

    const animateFab = (toValue: number) => {
        Animated.timing(fabScale, {
            toValue,
            duration: 160,
            useNativeDriver: true,
        }).start();
    };

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'Pending': return { bg: '#FEFCE8', text: Colors.gold };
            case 'In Progress': return { bg: '#FFFFFF', text: Colors.gold };
            case 'Completed': return { bg: '#F0FDF4', text: '#16A34A' };
            case 'Delivered': return { bg: '#ECFDF5', text: '#059669' };
            case 'Cancelled': return { bg: '#FEF2F2', text: '#EF4444' };
            default: return { bg: Colors.white, text: Colors.textSecondary };
        }
    };

    const renderItem = ({ item }: any) => {
        const status = item.statusLabel || 'Pending';
        const statusStyle = getStatusStyles(status);
        const customerName = item.customer?.name || 'Unknown';
        const orderNo = item.orderNumber || item.id;
        const amount = item.totalAmount || 0;
        const deliveryDate = item.deliveryDate ? new Date(item.deliveryDate).toLocaleDateString() : 'N/A';
        const orderCurrency = item.currency || 'NGN';

        return (
            <TouchableOpacity
                style={styles.card}
                onPress={() => router.push(`/orders/${item.id}`)}
            >
                <View style={styles.cardHeader}>
                    <View>
                        <Text style={styles.customerName}>{customerName}</Text>
                        <Text style={styles.orderNo}>{orderNo}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                        <Text style={[styles.statusText, { color: statusStyle.text }]}>{status}</Text>
                    </View>
                </View>
                <View style={styles.cardFooter}>
                    <View>
                        <Text style={styles.amountText}>
                            {getCurrencySymbol(orderCurrency)}{amount.toLocaleString()}
                        </Text>
                        <Text style={styles.deliveryText}>Delivery Date: {deliveryDate}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <Text style={styles.title}>Orders</Text>
                </View>

                <SearchField
                    containerStyle={styles.searchContainer}
                    placeholder="Search by order number or customer name"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            <View style={styles.content}>
                <View style={styles.filterContainer}>
                    <ScrollView 
                        horizontal 
                        showsHorizontalScrollIndicator={false} 
                        contentContainerStyle={styles.filterRow}
                        style={styles.filterScrollView}
                    >
                        {filters.map(f => (
                            <TouchableOpacity
                                key={f}
                                style={[styles.filterChip, activeFilter === f && styles.filterChipActive]}
                                onPress={() => setActiveFilter(f)}
                            >
                                <Text style={[styles.filterText, activeFilter === f && styles.filterTextActive]}>{f}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                {isLoading && rawOrders.length === 0 ? (
                    <SkeletonList count={6} />
                ) : rawOrders.length > 0 ? (
                    <FlatList
                        data={rawOrders}
                        renderItem={renderItem}
                        keyExtractor={item => item.id}
                        contentContainerStyle={styles.listContent}
                        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary} />}
                    />
                ) : (
                    <View style={styles.emptyContainer}>
                        <View style={styles.emptyIconContainer}>
                            <Ionicons name="bag-handle-outline" size={48} color={Colors.textSecondary} />
                        </View>
                        <Text style={styles.emptyTitle}>
                            {trimmedSearchQuery ? 'No matching orders' : 'No orders yet'}
                        </Text>
                        <Text style={styles.emptySub}>
                            {trimmedSearchQuery
                                ? 'Try a different order number or customer name.'
                                : 'Create your first order and keep your fashion business organized from day one.'}
                        </Text>
                        {!trimmedSearchQuery ? (
                            <TouchableOpacity
                                style={styles.createBtn}
                                onPress={() => router.push('/orders/new-order')}
                            >
                                <Ionicons name="add" size={20} color={Colors.white} />
                                <Text style={styles.createBtnText}>Create Order</Text>
                            </TouchableOpacity>
                        ) : null}
                    </View>
                )}
            </View>

            {!showCenteredCreateCta ? (
                <FAB onPress={() => router.push('/orders/new-order')} />
            ) : null}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    header: {
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: 16,
    },
    content: {
        flex: 1,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    text: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    title: {
        fontSize: 20,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    searchContainer: {},
    filterContainer: {
        marginBottom: 16,
    },
    filterScrollView: {
    },
    filterRow: {
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 24,
        marginBottom: 20,
    },
    filterChip: {
        paddingVertical: 6,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    filterChipActive: {
        backgroundColor: Colors.gold,
        borderColor: Colors.gold,
    },
    filterText: {
        fontSize: 12,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
    },
    filterTextActive: {
        color: Colors.white,
    },
    listContent: {
        padding: 24,
        paddingTop: 8,
        gap: 16,
        paddingBottom: 140,
    },
    card: {
        padding: 16,
        backgroundColor: Colors.white,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    customerName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    orderNo: {
        fontSize: 12,
        color: Colors.text,
    },
    statusBadge: {
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 8,
    },
    statusText: {
        fontSize: 10,
        fontWeight: Typography.weights.bold,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
    },
    amountText: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    deliveryText: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
    },
    listLoadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyIconContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: Colors.white,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
        borderWidth: 1,
        borderColor: Colors.border,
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
        marginBottom: 24,
    },
    createBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: Colors.primary,
        height: 52,
        width: '60%',
        borderRadius: 100,
    },
    createBtnText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.white,
    },
    fab: {
        position: 'absolute',
        bottom: 128,
        right: 32,
        width: 56,
        height: 56,
    },
    fabButton: {
        width: '100%',
        height: '100%',
        borderRadius: 28,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
    }
});
