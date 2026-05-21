import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { useCostCalculatorStore } from '../../src/stores/cost-calculator.store';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { formatCurrencyAmount } from '../../src/utils/currency';

export default function SummaryScreen() {
    const router = useRouter();
    const { currentCalculation, saveCalculation } = useCostCalculatorStore();
    const { currentCurrency } = useCurrencyStore();

    const materialsTotal = currentCalculation.items.reduce((acc, item) => acc + (item.cost * item.quantity), 0);
    const subtotal = materialsTotal + currentCalculation.workmanship + currentCalculation.profit + currentCalculation.shipping;
    const vatAmount = (subtotal * currentCalculation.vatRate) / 100;
    const totalWithVAT = subtotal + vatAmount;
    
    const margin = subtotal > 0 ? Math.round((currentCalculation.profit / subtotal) * 100) : 0;

    const handleSave = () => {
        saveCalculation();
        Alert.alert("Success", "Calculation saved successfully!", [
            { text: "OK", onPress: () => router.replace('/cost-calculator') }
        ]);
    };

    const breakdown = [
        { label: 'Materials Cost', value: materialsTotal },
        { label: 'Workmanship', value: currentCalculation.workmanship },
        { label: 'Profit', value: currentCalculation.profit },
        { label: 'Shipping / Handling', value: currentCalculation.shipping },
        { label: 'Subtotal', value: subtotal },
        { label: `VAT (${currentCalculation.vatRate}%)`, value: vatAmount },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Cost Summary" />

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.mainCard}>
                    <Text style={styles.finalPriceLabel}>Estimated Total Price</Text>
                    <Text style={styles.finalPriceValue}>
                        {formatCurrencyAmount(totalWithVAT, currentCurrency)}
                    </Text>

                    <View style={styles.statsRow}>
                        <View style={styles.stat}>
                            <Text style={styles.statLabel}>Profit</Text>
                            <Text style={[styles.statValue, { color: Colors.success }]}>
                                {formatCurrencyAmount(currentCalculation.profit, currentCurrency)}
                            </Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.stat}>
                            <Text style={styles.statLabel}>Margin</Text>
                            <Text style={styles.statValue}>{margin}%</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.breakdownSection}>
                    <Text style={styles.sectionTitle}>Cost Breakdown</Text>

                    <View style={styles.breakdownCard}>
                        {breakdown.map((item, index) => (
                            <View key={index} style={[
                                styles.breakdownRow,
                                item.label === 'Subtotal' && styles.subtotalRowDivider
                            ]}>
                                <Text style={styles.rowLabel}>{item.label}</Text>
                                <Text style={styles.rowValue}>
                                    {formatCurrencyAmount(item.value, currentCurrency)}
                                </Text>
                            </View>
                        ))}

                        <View style={styles.priceRow}>
                            <Text style={styles.priceLabel}>Total Price</Text>
                            <Text style={styles.priceValue}>
                                {formatCurrencyAmount(totalWithVAT, currentCurrency)}
                            </Text>
                        </View>
                    </View>
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.backHomeBtn}
                    onPress={() => router.replace('/(tabs)')}
                >
                    <Text style={styles.backHomeText}>Cancel</Text>
                </TouchableOpacity>
                <PrimaryButton
                    title="Save Calculation"
                    onPress={handleSave}
                    style={styles.saveBtn}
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
        padding: 24,
    },
    mainCard: {
        padding: 32,
        backgroundColor: Colors.white,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: Colors.border,
        alignItems: 'center',
        marginBottom: 32,
    },
    finalPriceLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 8,
    },
    finalPriceValue: {
        fontSize: 32,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 24,
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        paddingTop: 24,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    stat: {
        flex: 1,
        alignItems: 'center',
        gap: 4,
    },
    statLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    statValue: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    divider: {
        width: 1,
        height: 24,
        backgroundColor: '#E5E7EB',
    },
    breakdownSection: {
        gap: 16,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
    },
    breakdownCard: {
        padding: 24,
        backgroundColor: Colors.white,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    breakdownRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
    },
    rowLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    rowValue: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    subtotalRowDivider: {
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        marginTop: 8,
        paddingTop: 16,
    },
    priceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 2,
        borderTopColor: Colors.primary,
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
    },
    footer: {
        flexDirection: 'row',
        padding: 24,
        paddingBottom: 40,
        gap: 12,
        backgroundColor: Colors.white,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    backHomeBtn: {
        flex: 1,
        height: 52,
        borderRadius: 8,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    backHomeText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
    },
    saveBtn: {
        flex: 2,
    }
});
