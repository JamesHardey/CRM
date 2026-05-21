import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useCostCalculatorStore, Calculation } from '../../src/stores/cost-calculator.store';
import { formatCurrencyAmount } from '../../src/utils/currency';
import { FAB } from '../../src/components/FAB';

export default function CostCalculatorScreen() {
    const router = useRouter();
    const { savedCalculations, resetCurrent, deleteCalculation } = useCostCalculatorStore();

    const isEmpty = savedCalculations.length === 0;

    const handleNewCalculation = () => {
        resetCurrent();
        router.push('/cost-calculator/basic-info');
    };

    const handleDelete = (id: string, name: string) => {
        Alert.alert(
            "Delete Calculation",
            `Are you sure you want to delete "${name}"?`,
            [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: () => deleteCalculation(id) }
            ]
        );
    };

    const renderEmptyState = () => (
        <View style={styles.emptyContainer}>
            <View style={styles.iconContainer}>
                <Ionicons name="calculator-outline" size={64} color="#D1D5DB" />
            </View>
            <Text style={styles.emptyTitle}>No saved calculations yet recorded</Text>
            <Text style={styles.emptySubtitle}>Create your first calculation to track costs and profits</Text>
            <PrimaryButton
                title="+ New Calculation"
                onPress={handleNewCalculation}
                style={styles.newBtnSmall}
            />
        </View>
    );

    const renderItem = ({ item }: { item: Calculation }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/cost-calculator/${item.id}`)}
        >
            <View style={styles.cardHeader}>
                <Text style={styles.itemName}>{item.name}</Text>
                <TouchableOpacity onPress={() => handleDelete(item.id, item.name)}>
                    <Ionicons name="trash-outline" size={20} color={Colors.error} />
                </TouchableOpacity>
            </View>
            <View style={styles.cardContent}>
                <View style={styles.metric}>
                    <Text style={styles.metricLabel}>Total Price</Text>
                    <Text style={styles.metricValue}>
                        {formatCurrencyAmount(item.totalWithVAT, item.currency)}
                    </Text>
                </View>
                <View style={styles.metric}>
                    <Text style={styles.metricLabel}>Profit</Text>
                    <Text style={[styles.metricValue, { color: Colors.success }]}>
                        {formatCurrencyAmount(item.profit, item.currency)}
                    </Text>
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Cost Calculator" />

            <View style={{ flex: 1 }}>
                {isEmpty ? (
                    renderEmptyState()
                ) : (
                    <View style={styles.listContainer}>
                        <Text style={styles.sectionTitle}>Saved Calculations</Text>
                        <FlatList
                            data={savedCalculations}
                            renderItem={renderItem}
                            keyExtractor={item => item.id}
                            contentContainerStyle={styles.listContent}
                        />
                        <FAB 
                            onPress={handleNewCalculation} 
                            style={{ bottom: 56, right: 16 }}
                        />
                    </View>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
    },
    iconContainer: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    emptyTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        textAlign: 'center',
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 12,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 18,
        marginBottom: 32,
    },
    newBtnSmall: {
        width: '60%',
        paddingVertical: 12,
    },
    listContainer: {
        flex: 1,
        padding: 24,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
        marginBottom: 16,
    },
    listContent: {
        gap: 16,
    },
    card: {
        backgroundColor: Colors.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        padding: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    itemName: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    cardContent: {
        flexDirection: 'row',
        gap: 40,
    },
    metric: {
        gap: 4,
    },
    metricLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    metricValue: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
});
