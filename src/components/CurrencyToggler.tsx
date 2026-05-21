import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { useCurrencyStore } from '../stores/currency.store';
import { useBusiness } from '../hooks/useBusiness';
import { getAvailableCurrencies } from '../utils/currency';

interface CurrencyTogglerProps {
    onPress: () => void;
    style?: any;
}

export const CurrencyToggler: React.FC<CurrencyTogglerProps> = ({ onPress, style }) => {
    const { currentCurrency } = useCurrencyStore();
    
    return (
        <TouchableOpacity 
            style={[styles.container, style]} 
            onPress={onPress}
            activeOpacity={0.7}
        >
            <Text style={styles.text}>{currentCurrency || 'USD'}</Text>
            <Ionicons name="chevron-down" size={12} color="#64748B" />
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        width: 70,
        height: 32,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        gap: 4,
    },
    text: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
});
