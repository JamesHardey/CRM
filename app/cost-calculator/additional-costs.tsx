import React from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { useCostCalculatorStore } from '../../src/stores/cost-calculator.store';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { formatCurrencyAmount } from '../../src/utils/currency';
import { formatNumericInput, normalizeNumericInput, parseNumericInput } from '../../src/utils/number-input';

export default function AdditionalCostsScreen() {
    const router = useRouter();
    const { 
        currentCalculation, 
        setWorkmanship, 
        setProfit, 
        setShipping, 
        setVATRate 
    } = useCostCalculatorStore();
    const { currentCurrency } = useCurrencyStore();

    const materialsTotal = currentCalculation.items.reduce((acc, item) => acc + (item.cost * item.quantity), 0);
    const subtotal = materialsTotal + currentCalculation.workmanship + currentCalculation.profit + currentCalculation.shipping;
    const vatAmount = (subtotal * currentCalculation.vatRate) / 100;
    const totalWithVAT = subtotal + vatAmount;

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Additional Costs" />

            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.content}>
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Additional Fees</Text>
                        
                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Workmanship</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="0.00"
                                keyboardType="numeric"
                                value={currentCalculation.workmanship === 0 ? '' : formatNumericInput(currentCalculation.workmanship.toString())}
                                onChangeText={(text) => setWorkmanship(parseNumericInput(text) || 0)}
                            />
                        </View>

                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Profit Margin</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="0.00"
                                keyboardType="numeric"
                                value={currentCalculation.profit === 0 ? '' : formatNumericInput(currentCalculation.profit.toString())}
                                onChangeText={(text) => setProfit(parseNumericInput(text) || 0)}
                            />
                        </View>

                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Shipping / Handling</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="0.00"
                                keyboardType="numeric"
                                value={currentCalculation.shipping === 0 ? '' : formatNumericInput(currentCalculation.shipping.toString())}
                                onChangeText={(text) => setShipping(parseNumericInput(text) || 0)}
                            />
                        </View>
                    </View>

                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>VAT Rate (%)</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="7.5"
                            keyboardType="numeric"
                            value={currentCalculation.vatRate.toString()}
                            onChangeText={(text) => setVATRate(parseNumericInput(normalizeNumericInput(text)) || 0)}
                        />
                        <View style={styles.presetRow}>
                            {[0, 7.5, 15].map(rate => (
                                <TouchableOpacity
                                    key={rate}
                                    style={[styles.presetBtn, currentCalculation.vatRate === rate && styles.presetBtnActive]}
                                    onPress={() => setVATRate(rate)}
                                >
                                    <Text style={[styles.presetText, currentCalculation.vatRate === rate && styles.presetTextActive]}>
                                        {rate}%
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    <View style={styles.summaryCard}>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Materials Total:</Text>
                            <Text style={styles.summaryValue}>{formatCurrencyAmount(materialsTotal, currentCurrency)}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Additional Fees:</Text>
                            <Text style={styles.summaryValue}>
                                {formatCurrencyAmount(currentCalculation.workmanship + currentCalculation.profit + currentCalculation.shipping, currentCurrency)}
                            </Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>VAT ({currentCalculation.vatRate}%):</Text>
                            <Text style={styles.summaryValue}>{formatCurrencyAmount(vatAmount, currentCurrency)}</Text>
                        </View>
                        <View style={[styles.summaryRow, styles.totalRow]}>
                            <Text style={styles.totalLabel}>Total Estimated Price:</Text>
                            <Text style={styles.totalValue}>{formatCurrencyAmount(totalWithVAT, currentCurrency)}</Text>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            <View style={styles.footer}>
                <PrimaryButton
                    title="Review Summary"
                    onPress={() => router.replace('/cost-calculator/summary')}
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
        gap: 16,
    },
    card: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        borderColor: Colors.border,
        gap: 16,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 8,
    },
    formGroup: {
        gap: 8,
    },
    label: {
        fontSize: 14,
        color: Colors.textSecondary,
        fontWeight: Typography.weights.medium,
    },
    input: {
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        paddingHorizontal: 16,
        fontSize: 16,
        color: Colors.text,
    },
    presetRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 8,
    },
    presetBtn: {
        flex: 1,
        height: 40,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F9FAFB',
    },
    presetBtnActive: {
        borderColor: Colors.primary,
        backgroundColor: '#EFF6FF',
    },
    presetText: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    presetTextActive: {
        color: Colors.primary,
        fontWeight: Typography.weights.bold,
    },
    summaryCard: {
        backgroundColor: '#F0F9FF',
        borderRadius: 16,
        padding: 20,
        gap: 12,
        marginTop: 8,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: 13,
        color: Colors.textSecondary,
    },
    summaryValue: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    totalRow: {
        marginTop: 8,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#BAE6FD',
    },
    totalLabel: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    totalValue: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    footer: {
        padding: 24,
        paddingBottom: 40,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    }
});
