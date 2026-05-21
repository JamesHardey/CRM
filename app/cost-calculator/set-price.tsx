import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';

export default function SetPriceScreen() {
    const router = useRouter();
    const [pricingMethod, setPricingMethod] = useState<'selling' | 'margin'>('selling');

    const costs = {
        materials: 18000,
        workmanship: 3500,
        totalCost: 21500
    };

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Set Your Price" />

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.summaryCard}>
                    <Text style={styles.totalCostLabel}>Total Cost</Text>
                    <Text style={styles.totalCostValue}>${costs.totalCost.toLocaleString()}</Text>

                    <View style={styles.breakdown}>
                        <View style={styles.breakdownRow}>
                            <Text style={styles.breakdownLabel}>Materials</Text>
                            <Text style={styles.breakdownValue}>${costs.materials.toLocaleString()}</Text>
                        </View>
                        <View style={styles.breakdownRow}>
                            <Text style={styles.breakdownLabel}>Workmanship</Text>
                            <Text style={styles.breakdownValue}>${costs.workmanship.toLocaleString()}</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.methodSection}>
                    <Text style={styles.sectionTitle}>Choose Pricing Method</Text>

                    <TouchableOpacity
                        style={[styles.radioItem, pricingMethod === 'selling' && styles.radioItemActive]}
                        onPress={() => setPricingMethod('selling')}
                    >
                        <View style={[styles.radio, pricingMethod === 'selling' && styles.radioActive]}>
                            {pricingMethod === 'selling' && <View style={styles.radioInner} />}
                        </View>
                        <Text style={[styles.radioText, pricingMethod === 'selling' && styles.radioTextActive]}>I want to set my Selling Price</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.radioItem, pricingMethod === 'margin' && styles.radioItemActive]}
                        onPress={() => setPricingMethod('margin')}
                    >
                        <View style={[styles.radio, pricingMethod === 'margin' && styles.radioActive]}>
                            {pricingMethod === 'margin' && <View style={styles.radioInner} />}
                        </View>
                        <Text style={[styles.radioText, pricingMethod === 'margin' && styles.radioTextActive]}>I want to set my Profit Margin</Text>
                    </TouchableOpacity>
                </View>

                {pricingMethod === 'selling' ? (
                    <View style={styles.inputSection}>
                        <Text style={styles.label}>Selling Price</Text>
                        <View style={styles.inputWrapper}>
                            <Text style={styles.inputPrefix}>$</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="36000"
                                keyboardType="numeric"
                            />
                        </View>

                        <View style={styles.infoRow}>
                            <View style={styles.infoBox}>
                                <Text style={styles.infoLabel}>Profit</Text>
                                <Text style={styles.infoValue}>$14,500</Text>
                            </View>
                            <View style={styles.infoBox}>
                                <Text style={styles.infoLabel}>Margin</Text>
                                <Text style={styles.infoValue}>40%</Text>
                            </View>
                        </View>
                    </View>
                ) : (
                    <View style={styles.inputSection}>
                        <Text style={styles.label}>Profit Margin (%)</Text>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={styles.input}
                                placeholder="35"
                                keyboardType="numeric"
                            />
                            <Text style={styles.inputSuffix}>%</Text>
                        </View>

                        <View style={styles.recommendationBox}>
                            <View style={styles.recRow}>
                                <Text style={styles.recLabel}>Recommended Selling Price:</Text>
                                <Text style={styles.recValue}>$29,025</Text>
                            </View>
                            <View style={styles.recRow}>
                                <Text style={styles.recLabel}>Expected Profit:</Text>
                                <Text style={styles.recValue}>$7,525</Text>
                            </View>
                        </View>
                    </View>
                )}
            </ScrollView>

            <View style={styles.footer}>
                <View style={styles.finalPriceRow}>
                    <Text style={styles.finalPriceLabel}>Final Price</Text>
                    <Text style={styles.finalPriceValue}>$29,025</Text>
                </View>
                <PrimaryButton
                    title="View Summary"
                    onPress={() => router.push('/cost-calculator/summary')}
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
    summaryCard: {
        backgroundColor: Colors.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        padding: 20,
        marginBottom: 32,
    },
    totalCostLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    totalCostValue: {
        fontSize: 24,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 20,
    },
    breakdown: {
        gap: 12,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#FFFFFF',
    },
    breakdownRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    breakdownLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    breakdownValue: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    methodSection: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
        marginBottom: 16,
    },
    radioItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        marginBottom: 12,
    },
    radioItemActive: {
        borderColor: '#FDE68A',
        backgroundColor: '#FFFBEB',
    },
    radio: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: Colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    radioActive: {
        borderColor: '#D97706',
    },
    radioInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#D97706',
    },
    radioText: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    radioTextActive: {
        color: Colors.text,
        fontWeight: Typography.weights.bold,
    },
    inputSection: {
        gap: 12,
    },
    label: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 56,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        gap: 8,
    },
    inputPrefix: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    inputSuffix: {
        fontSize: 18,
        color: Colors.textSecondary,
    },
    input: {
        flex: 1,
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    infoRow: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 8,
    },
    infoBox: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        padding: 12,
        borderRadius: 8,
        gap: 4,
    },
    infoLabel: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    infoValue: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    recommendationBox: {
        backgroundColor: '#F0FAFF',
        padding: 16,
        borderRadius: 12,
        gap: 12,
        marginTop: 8,
    },
    recRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    recLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    recValue: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    footer: {
        padding: 24,
        paddingBottom: 40,
        backgroundColor: Colors.white,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    finalPriceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    finalPriceLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    finalPriceValue: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    }
});
