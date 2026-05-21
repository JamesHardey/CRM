import React from 'react';
import { Text, TouchableOpacity, StyleSheet, StyleProp, ViewStyle, TextStyle, ActivityIndicator } from 'react-native';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';

interface PrimaryButtonProps {
    title: string;
    onPress: () => void;
    disabled?: boolean;
    loading?: boolean;
    style?: StyleProp<ViewStyle>;
    disabledStyle?: StyleProp<ViewStyle>;
    textStyle?: StyleProp<TextStyle>;
    children?: React.ReactNode;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({ title, onPress, disabled, loading, style, disabledStyle, textStyle, children }) => {
    return (
        <TouchableOpacity
            style={[
                styles.button,
                style,
                (disabled || loading) && styles.disabled,
                (disabled || loading) && disabledStyle,
            ]}
            onPress={onPress}
            disabled={disabled || loading}
            activeOpacity={0.8}
        >
            {loading ? (
                <ActivityIndicator color={Colors.white} />
            ) : children ? (
                children
            ) : (
                <Text style={[styles.text, textStyle]}>{title}</Text>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        backgroundColor: Colors.primary,
        height: 56,
        borderRadius: 100,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
    },
    disabled: {
        backgroundColor: '#BAE6FD',
    },
    text: {
        color: Colors.white,
        fontSize: 16,
        fontWeight: Typography.weights.semibold,
        fontFamily: Typography.primary,
    },
});
