import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { useSubscription } from '../../hooks/useSubscription';
import { PlanFeature } from '../../stores/subscription.store';

interface FeatureGateProps {
    feature: keyof PlanFeature;
    children: React.ReactNode;
    showLock?: boolean;
    hideButton?: boolean;
}

export const FeatureGate: React.FC<FeatureGateProps> = ({
    feature,
    children,
    showLock = true,
    hideButton = false,
}) => {
    const { checkGate, setPricingModalOpen } = useSubscription();
    const hasAccess = checkGate(feature);

    if (hasAccess) {
        return <>{children}</>;
    }

    if (!showLock) {
        return null;
    }

    return (
        <View style={styles.lockedContainer}>
            <View style={styles.lockIconCircle}>
                <Ionicons name="lock-closed" size={24} color={Colors.primary} />
            </View>
            <Text style={styles.lockedTitle}>Premium Feature</Text>
            <Text style={styles.lockedSubtitle}>
                Upgrade your plan to unlock detailed analytics and insights.
            </Text>
            {!hideButton && (
                <TouchableOpacity
                    style={styles.upgradeBtn}
                    onPress={() => setPricingModalOpen(true)}
                >
                    <Text style={styles.upgradeBtnText}>Upgrade Now</Text>
                </TouchableOpacity>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    lockedContainer: {
        padding: 32,
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginVertical: 12,
    },
    lockIconCircle: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#F0F9FF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    lockedTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 8,
    },
    lockedSubtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 20,
    },
    upgradeBtn: {
        backgroundColor: Colors.primary,
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 12,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    upgradeBtnText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.white,
    },
});
