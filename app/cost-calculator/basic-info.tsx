import React from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { useCostCalculatorStore } from '../../src/stores/cost-calculator.store';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { useBusiness } from '../../src/hooks/useBusiness';
import { getAvailableCurrencies } from '../../src/utils/currency';

export default function BasicInfoScreen() {
    const router = useRouter();
    const { currentCalculation, setName } = useCostCalculatorStore();
    const { currentCurrency, setCurrency } = useCurrencyStore();
    const { data: business } = useBusiness();

    const availableCurrencies = React.useMemo(() => getAvailableCurrencies(business), [business]);

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Basic Info" />

            <View style={styles.content}>
                <View style={styles.form}>
                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Clothing name (optional)</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g. Wedding Gown"
                            value={currentCalculation.name}
                            onChangeText={setName}
                        />
                    </View>

                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Currency</Text>
                        <View style={styles.currencyRow}>
                            {availableCurrencies.map((item) => (
                                <TouchableOpacity
                                    key={item.code}
                                    style={[styles.currencyBtn, currentCurrency === item.code && styles.currencyBtnActive]}
                                    onPress={() => setCurrency(item.code)}
                                >
                                    <View style={[styles.radio, currentCurrency === item.code && styles.radioActive]}>
                                        {currentCurrency === item.code && <View style={styles.radioInner} />}
                                    </View>
                                    <Text style={[styles.currencyText, currentCurrency === item.code && styles.currencyTextActive]}>
                                        {item.symbol} {item.code}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>
            </View>

            <View style={styles.footer}>
                <PrimaryButton
                    title="Start Adding Costs"
                    onPress={() => router.replace('/cost-calculator/materials')}
                    disabled={!currentCalculation.name.trim()}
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
    form: {
        gap: 24,
    },
    formGroup: {
        gap: 8,
    },
    label: {
        fontSize: 14,
        color: Colors.text,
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
    selectInput: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        paddingHorizontal: 16,
    },
    selectText: {
        fontSize: 16,
        color: Colors.textSecondary,
    },
    currencyRow: {
        flexDirection: 'row',
        gap: 12,
    },
    currencyBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        paddingHorizontal: 16,
    },
    currencyBtnActive: {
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
    currencyText: {
        fontSize: 14,
        color: Colors.textSecondary,
        fontWeight: Typography.weights.medium,
    },
    currencyTextActive: {
        color: Colors.text,
        fontWeight: Typography.weights.bold,
    },
    footer: {
        padding: 24,
        paddingBottom: 40,
    }
});
