import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { BottomSheetModal } from './BottomSheetModal';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { Ionicons } from '@expo/vector-icons';
import { getAvailableCurrencies } from '../utils/currency';
import { useBusiness } from '../hooks/useBusiness';

interface CurrencySelectorProps {
    visible: boolean;
    onClose: () => void;
    currentCurrency: string;
    onSelect: (currency: string) => void;
}

export const CurrencySelector: React.FC<CurrencySelectorProps> = ({
    visible,
    onClose,
    currentCurrency,
    onSelect,
}) => {
    const { data: business } = useBusiness();
    const availableCurrencies = React.useMemo(() => getAvailableCurrencies(business), [business]);

    return (
        <BottomSheetModal visible={visible} onClose={onClose}>
            <View style={styles.container}>
                <Text style={styles.title}>Select Currency</Text>
                <Text style={styles.subtitle}>Choose your preferred currency for transactions</Text>
                
                <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
                    {availableCurrencies.map((item) => (
                        <TouchableOpacity
                            key={item.code}
                            style={[
                                styles.currencyItem,
                                currentCurrency === item.code && styles.selectedItem
                            ]}
                            onPress={() => {
                                onSelect(item.code);
                                onClose();
                            }}
                        >
                             <View style={styles.currencyInfo}>
                                <View style={styles.symbolContainer}>
                                    <Text style={styles.symbol}>{item.symbol}</Text>
                                </View>
                                <View>
                                    <Text style={styles.currencyCode}>{item.code}</Text>
                                    <Text style={styles.currencyName}>{item.name}</Text>
                                </View>
                            </View>
                            <View style={[
                                styles.radio,
                                currentCurrency === item.code && styles.radioSelected
                            ]}>
                                {currentCurrency === item.code && <View style={styles.radioInner} />}
                            </View>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>
        </BottomSheetModal>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 24,
        paddingTop: 8,
        paddingBottom: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 24,
    },
    list: {
        maxHeight: 400,
    },
    currencyItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        paddingHorizontal: 16,
        borderRadius: 16,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.white,
    },
    selectedItem: {
        borderColor: Colors.gold,
        backgroundColor: '#FEFCE8',
    },
    currencyInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    symbolContainer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.white,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    symbol: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    currencyCode: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    currencyName: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    radio: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: Colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    radioSelected: {
        borderColor: Colors.gold,
    },
    radioInner: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: Colors.gold,
    },
});
