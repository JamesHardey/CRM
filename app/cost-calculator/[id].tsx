import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { Ionicons } from '@expo/vector-icons';
import { useCostCalculatorStore } from '../../src/stores/cost-calculator.store';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { formatCurrencyAmount } from '../../src/utils/currency';
import { dismissToWithFallback } from '../../src/utils/flow-navigation';

export default function CalculationDetailsScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const { savedCalculations, deleteCalculation, loadCalculation } = useCostCalculatorStore();
    const { currentCurrency } = useCurrencyStore();

    const calculation = savedCalculations.find(c => c.id === id);

    if (!calculation) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Not Found" onBack={() => dismissToWithFallback(router, '/cost-calculator', '/cost-calculator')} />
                <View style={styles.center}>
                    <Text>Calculation not found.</Text>
                    <TouchableOpacity onPress={() => dismissToWithFallback(router, '/cost-calculator', '/cost-calculator')}>
                        <Text style={{ color: Colors.primary, marginTop: 16 }}>Go Back</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    const materialsTotal = calculation.items.reduce((acc, item) => acc + (item.cost * item.quantity), 0);
    const subtotal = materialsTotal + calculation.workmanship + calculation.profit + calculation.shipping;
    const vatAmount = (subtotal * calculation.vatRate) / 100;
    const totalWithVAT = subtotal + vatAmount;
    const margin = subtotal > 0 ? Math.round((calculation.profit / subtotal) * 100) : 0;

    const handleDelete = () => {
        Alert.alert(
            "Delete Calculation",
            "Are you sure you want to delete this calculation?",
            [
                { text: "Cancel", style: "cancel" },
                { 
                    text: "Delete", 
                    style: "destructive", 
                    onPress: () => {
                        deleteCalculation(id as string);
                        router.back();
                    } 
                }
            ]
        );
    };

    const handleEdit = () => {
        loadCalculation(id as string);
        router.push('/cost-calculator/basic-info');
    };

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader
                title="Cost Details"
                onBack={() => dismissToWithFallback(router, '/cost-calculator', '/cost-calculator')}
                rightComponent={
                    <View style={styles.headerRight}>
                        <TouchableOpacity style={styles.headerAction} onPress={handleEdit}>
                            <Ionicons name="create-outline" size={18} color={Colors.primary} />
                            <Text style={styles.actionText}>Edit</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.headerAction} onPress={handleDelete}>
                            <Ionicons name="trash-outline" size={18} color={Colors.error} />
                            <Text style={[styles.actionText, { color: Colors.error }]}>Delete</Text>
                        </TouchableOpacity>
                    </View>
                }
            />

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.headerInfo}>
                    <Text style={styles.itemName}>{calculation.name}</Text>
                    <Text style={styles.dateInfo}>
                        Created: {new Date(calculation.createdAt).toLocaleDateString()}
                    </Text>
                </View>

                <View style={styles.mainStatsRow}>
                    <View style={styles.sellingBox}>
                        <Text style={styles.statLabel}>Estimated Total Price</Text>
                        <Text style={styles.sellingValue}>
                            {formatCurrencyAmount(totalWithVAT, calculation.currency)}
                        </Text>
                    </View>
                    <View style={styles.subStatsRow}>
                        <View style={styles.statBox}>
                            <Text style={styles.statLabel}>Cost Price</Text>
                            <Text style={styles.statValue}>
                                {formatCurrencyAmount(subtotal - calculation.profit, calculation.currency)}
                            </Text>
                        </View>
                        <View style={styles.statBox}>
                            <Text style={styles.statLabel}>Profit</Text>
                            <Text style={[styles.statValue, { color: Colors.success }]}>
                                {formatCurrencyAmount(calculation.profit, calculation.currency)}
                            </Text>
                        </View>
                        <View style={styles.statBox}>
                            <Text style={styles.statLabel}>Margin</Text>
                            <Text style={styles.statValue}>{margin}%</Text>
                        </View>
                    </View>
                </View>

                <Text style={styles.sectionTitle}>Materials Breakdown</Text>
                <View style={styles.itemsList}>
                    {calculation.items.map((m, i) => (
                        <View key={m.id} style={styles.listItem}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.itemLabel}>{m.name}</Text>
                                <Text style={styles.itemMeta}>{m.quantity} {m.unit} × {formatCurrencyAmount(m.cost, calculation.currency)}</Text>
                            </View>
                            <Text style={styles.itemVal}>
                                {formatCurrencyAmount(m.cost * m.quantity, calculation.currency)}
                            </Text>
                        </View>
                    ))}
                    <View style={styles.sectionSubtotal}>
                        <Text style={styles.subtotalLabel}>Materials Subtotal</Text>
                        <Text style={styles.subtotalVal}>
                            {formatCurrencyAmount(materialsTotal, calculation.currency)}
                        </Text>
                    </View>
                </View>

                <Text style={styles.sectionTitle}>Additional Fees</Text>
                <View style={styles.itemsList}>
                    <View style={styles.listItem}>
                        <Text style={styles.itemLabel}>Workmanship</Text>
                        <Text style={styles.itemVal}>
                            {formatCurrencyAmount(calculation.workmanship, calculation.currency)}
                        </Text>
                    </View>
                    <View style={styles.listItem}>
                        <Text style={styles.itemLabel}>Profit Margin</Text>
                        <Text style={styles.itemVal}>
                            {formatCurrencyAmount(calculation.profit, calculation.currency)}
                        </Text>
                    </View>
                    <View style={styles.listItem}>
                        <Text style={styles.itemLabel}>Shipping / Handling</Text>
                        <Text style={styles.itemVal}>
                            {formatCurrencyAmount(calculation.shipping, calculation.currency)}
                        </Text>
                    </View>
                </View>

                <Text style={styles.sectionTitle}>Final Breakdown</Text>
                <View style={styles.breakdownCard}>
                    <View style={styles.breakdownRow}>
                        <Text style={styles.rowLabel}>Subtotal</Text>
                        <Text style={styles.rowValue}>
                            {formatCurrencyAmount(subtotal, calculation.currency)}
                        </Text>
                    </View>
                    <View style={styles.breakdownRow}>
                        <Text style={styles.rowLabel}>VAT ({calculation.vatRate}%)</Text>
                        <Text style={styles.rowValue}>
                            {formatCurrencyAmount(vatAmount, calculation.currency)}
                        </Text>
                    </View>
                    <View style={styles.priceRow}>
                        <Text style={styles.priceLabel}>Grand Total</Text>
                        <Text style={styles.priceValue}>
                            {formatCurrencyAmount(totalWithVAT, calculation.currency)}
                        </Text>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    headerRight: {
        flexDirection: 'row',
        gap: 12,
        marginRight: 8,
    },
    headerAction: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    actionText: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    content: {
        padding: 24,
    },
    headerInfo: {
        marginBottom: 24,
    },
    itemName: {
        fontSize: 24,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    dateInfo: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    mainStatsRow: {
        backgroundColor: '#F0F9FF',
        borderRadius: 16,
        padding: 24,
        marginBottom: 32,
        borderWidth: 1,
        borderColor: '#E0F2FE',
    },
    sellingBox: {
        alignItems: 'center',
        marginBottom: 20,
    },
    statLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    sellingValue: {
        fontSize: 32,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    subStatsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#BAE6FD',
    },
    statBox: {
        alignItems: 'center',
    },
    statValue: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 16,
        marginTop: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    itemsList: {
        marginBottom: 24,
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        padding: 16,
    },
    listItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    itemLabel: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    itemMeta: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    itemVal: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    sectionSubtotal: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 12,
    },
    subtotalLabel: {
        fontSize: 12,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
    },
    subtotalVal: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    breakdownCard: {
        padding: 20,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 40,
    },
    breakdownRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
    },
    rowLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    rowValue: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    priceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    priceLabel: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    priceValue: {
        fontSize: 20,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    }
});
