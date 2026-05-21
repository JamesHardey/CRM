import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { Ionicons } from '@expo/vector-icons';
import { useInvoiceStore } from '../../src/stores/invoice.store';
import { INVOICE_FLOW_ROUTES } from '../../src/utils/flow-navigation';

export default function NewInvoiceScreen() {
    const router = useRouter();
    const { reset } = useInvoiceStore();

    useEffect(() => {
        reset();
    }, [reset]);

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="New Invoice" onBack={() => router.replace(INVOICE_FLOW_ROUTES.exit)} />

            <View style={styles.content}>
                <Text style={styles.sectionTitle}>Invoice form</Text>

                <View style={styles.options}>
                    <TouchableOpacity
                        style={styles.optionBtn}
                        onPress={() => router.push('/invoices/select-order')}
                    >
                        <View style={styles.optionMain}>
                            <Text style={styles.optionTitle}>Create From Existing Order</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.optionBtn}
                        onPress={() => router.push('/invoices/add-products')}
                    >
                        <View style={styles.optionMain}>
                            <Text style={styles.optionTitle}>Add Products Manually</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                </View>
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
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
        marginBottom: 16,
    },
    options: {
        gap: 16,
    },
    optionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 20,
        backgroundColor: Colors.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    optionMain: {
        flex: 1,
    },
    optionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    }
});
