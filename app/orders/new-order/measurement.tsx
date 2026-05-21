import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../../src/theme/colors';
import { Typography } from '../../../src/theme/typography';
import { AppHeader } from '../../../src/components/AppHeader';
import { BottomSheetModal } from '../../../src/components/BottomSheetModal';
import { PrimaryButton } from '../../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { useOrderStore } from '../../../src/stores/order.store';
import { useMeasurementFields, useMeasurements } from '../../../src/hooks/useMeasurements';
import { useToast } from '../../../src/components/Toast';
import {
    getMeasurementFieldsByGender,
    groupMeasurementFields,
} from '../../../src/utils/measurement-fields';
import { getCustomerRouteParams, goBackWithFallback, ORDER_FLOW_ROUTES } from '../../../src/utils/flow-navigation';

export default function MeasurementSelectionScreen() {
    const router = useRouter();
    const {
        customer,
        measurementType: selectedOption,
        measurements,
        selectedMeasurementId,
        measurementUnit,
        setMeasurementType: setSelectedOption,
        setSelectedMeasurement,
        setMeasurementUnit,
    } = useOrderStore();
    const { showToast } = useToast();
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const { data, isLoading } = useMeasurements(
        customer?.id ? { customerId: customer.id, unit: measurementUnit } : undefined
    );
    const { data: measurementFieldsData } = useMeasurementFields(
        customer?.gender,
    );
    const savedMeasurement = data?.measurements?.[0];
    const effectiveMeasurements = selectedMeasurementId ? measurements : (savedMeasurement?.measurements || {});
    const savedMeasurementId = selectedMeasurementId || savedMeasurement?.id || null;

    const splitMeasurements = (values: Record<string, string>) => {
        const groupedFields = groupMeasurementFields(
            getMeasurementFieldsByGender(
                measurementFieldsData?.fields,
                customer?.gender,
            ),
            values,
        );
        const mapSection = (fields: Array<{ key: string; label: string }>) =>
            fields
                .filter((field) => values[field.key])
                .map((field) => ({ k: field.label, v: `${values[field.key]}${measurementUnit === 'inch' ? '"' : 'cm'}` }));

        return {
            upper: mapSection(groupedFields.upper),
            mid: mapSection(groupedFields.mid),
            lower: mapSection(groupedFields.lower),
            custom: mapSection(groupedFields.custom),
        };
    };

    const savedMeasurements = splitMeasurements(effectiveMeasurements);
    const hasSavedMeasurements = Object.keys(savedMeasurement?.measurements || {}).length > 0;

    const handleContinue = () => {
        if (selectedOption === 'saved') {
            if (!hasSavedMeasurements && Object.keys(effectiveMeasurements).length === 0) {
                setSelectedMeasurement({
                    id: null,
                    measurements: {},
                });
                router.push({
                    pathname: ORDER_FLOW_ROUTES.timeline,
                    params: getCustomerRouteParams(customer),
                });
                return;
            }
            setShowConfirmModal(true);
        } else {
            router.push({
                pathname: '/body-measurement/add-details',
                params: {
                    customerId: customer?.id,
                    customerName: customer?.name,
                    gender: customer?.gender || 'Male',
                    phone: customer?.phone || '',
                    email: customer?.email || '',
                    address: customer?.address || '',
                    status: customer?.statusLabel || 'New',
                    returnTo: '/orders/new-order/measurement',
                },
            });
        }
    };

    const renderDataBlock = (title: string, data: any[]) => (
        <View style={styles.dataBlock}>
            <Text style={styles.blockTitle}>{title}</Text>
            <View style={styles.grid}>
                {data.map((item, idx) => (
                    <View key={idx} style={styles.gridItem}>
                        <Text style={styles.gridLabel}>{item.k}</Text>
                        <Text style={styles.gridValue}>{item.v}</Text>
                    </View>
                ))}
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Measurement" onBack={() => goBackWithFallback(router, ORDER_FLOW_ROUTES.materials)} />

            <View style={styles.content}>
                <View style={styles.unitToggle}>
                    <TouchableOpacity
                        style={[styles.unitBtn, measurementUnit === 'inch' && styles.unitBtnActive]}
                        onPress={() => setMeasurementUnit('inch')}
                    >
                        <Text style={[styles.unitText, measurementUnit === 'inch' && styles.unitTextActive]}>Inches (in)</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.unitBtn, measurementUnit === 'cm' && styles.unitBtnActive]}
                        onPress={() => setMeasurementUnit('cm')}
                    >
                        <Text style={[styles.unitText, measurementUnit === 'cm' && styles.unitTextActive]}>Centimeters (cm)</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.label}>How would you like to take measurement</Text>

                <TouchableOpacity
                    style={[styles.optionCard, selectedOption === 'saved' && styles.selectedCard]}
                    onPress={() => setSelectedOption('saved')}
                    disabled={isLoading}
                >
                    <View style={styles.optionInfo}>
                        <View style={styles.optionIconBox}>
                            <Ionicons name="folder-outline" size={24} color={selectedOption === 'saved' ? Colors.white : Colors.textSecondary} />
                        </View>
                        <Text style={[styles.optionText, selectedOption === 'saved' && styles.selectedText]}>
                            Use saved measurements
                        </Text>
                    </View>
                    <Ionicons
                        name={selectedOption === 'saved' ? "radio-button-on" : "radio-button-off"}
                        size={24}
                        color={selectedOption === 'saved' ? Colors.white : Colors.border}
                    />
                </TouchableOpacity>
                {hasSavedMeasurements ? (
                    <View style={styles.savedMeasurementNote}>
                        <Svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <Path d="M7.33399 11.332H8.66732V7.33203H7.33399V11.332ZM8.47599 5.80736C8.60354 5.67936 8.66732 5.52092 8.66732 5.33203C8.66732 5.14314 8.60332 4.98492 8.47532 4.85736C8.34732 4.72981 8.1891 4.66581 8.00065 4.66536C7.81221 4.66492 7.65399 4.72892 7.52599 4.85736C7.39799 4.98581 7.33399 5.14403 7.33399 5.33203C7.33399 5.52003 7.39799 5.67848 7.52599 5.80736C7.65399 5.93625 7.81221 6.00003 8.00065 5.9987C8.1891 5.99736 8.34754 5.93336 8.47599 5.8067M8.00065 14.6654C7.07843 14.6654 6.21176 14.4903 5.40065 14.14C4.58954 13.7898 3.88399 13.3149 3.28399 12.7154C2.68399 12.1158 2.2091 11.4103 1.85932 10.5987C1.50954 9.78714 1.33443 8.92048 1.33399 7.9987C1.33354 7.07692 1.50865 6.21025 1.85932 5.3987C2.20999 4.58714 2.68487 3.88159 3.28399 3.28203C3.8831 2.68248 4.58865 2.20759 5.40065 1.85736C6.21265 1.50714 7.07932 1.33203 8.00065 1.33203C8.92199 1.33203 9.78865 1.50714 10.6007 1.85736C11.4127 2.20759 12.1182 2.68248 12.7173 3.28203C13.3164 3.88159 13.7915 4.58714 14.1427 5.3987C14.4938 6.21025 14.6687 7.07692 14.6673 7.9987C14.666 8.92048 14.4909 9.78714 14.142 10.5987C13.7931 11.4103 13.3182 12.1158 12.7173 12.7154C12.1164 13.3149 11.4109 13.79 10.6007 14.1407C9.79043 14.4914 8.92376 14.6663 8.00065 14.6654ZM8.00065 13.332C9.48954 13.332 10.7507 12.8154 11.784 11.782C12.8173 10.7487 13.334 9.48759 13.334 7.9987C13.334 6.50981 12.8173 5.2487 11.784 4.21536C10.7507 3.18203 9.48954 2.66536 8.00065 2.66536C6.51176 2.66536 5.25065 3.18203 4.21732 4.21536C3.18399 5.2487 2.66732 6.50981 2.66732 7.9987C2.66732 9.48759 3.18399 10.7487 4.21732 11.782C5.25065 12.8154 6.51176 13.332 8.00065 13.332Z" fill="#78716C"/>
                        </Svg>
                        <Text style={styles.savedMeasurementNoteText}>{customer?.name} has saved body measurement</Text>
                    </View>
                ) : null}

                <TouchableOpacity
                    style={[styles.optionCard, selectedOption === 'new' && styles.selectedCard]}
                    onPress={() => setSelectedOption('new')}
                >
                    <View style={styles.optionInfo}>
                        <View style={styles.optionIconBox}>
                            <Ionicons name="add-circle-outline" size={24} color={selectedOption === 'new' ? Colors.white : Colors.textSecondary} />
                        </View>
                        <Text style={[styles.optionText, selectedOption === 'new' && styles.selectedText]}>Add a new measurement</Text>
                    </View>
                    <Ionicons
                        name={selectedOption === 'new' ? "radio-button-on" : "radio-button-off"}
                        size={24}
                        color={selectedOption === 'new' ? Colors.white : Colors.border}
                    />
                </TouchableOpacity>

                {isLoading ? (
                    <View style={styles.loadingWrap}>
                        <ActivityIndicator color={Colors.primary} />
                    </View>
                ) : null}
            </View>

            <View style={styles.footer}>
                <PrimaryButton
                    title="Continue"
                    onPress={handleContinue}
                    disabled={!selectedOption}
                />
            </View>

            {/* Confirm Saved Measurement Modal */}
            <BottomSheetModal visible={showConfirmModal} onClose={() => setShowConfirmModal(false)}>
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Confirm saved measurement</Text>
                        <TouchableOpacity onPress={() => setShowConfirmModal(false)}>
                            <Ionicons name="close" size={24} color={Colors.text} />
                        </TouchableOpacity>
                    </View>
                    <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
                        {renderDataBlock('Upper Body', savedMeasurements.upper)}
                        {renderDataBlock('Mid Body', savedMeasurements.mid)}
                        {renderDataBlock('Lower Body', savedMeasurements.lower)}
                        {savedMeasurements.custom.length > 0 && renderDataBlock('Custom Measurements', savedMeasurements.custom)}

                        <TouchableOpacity
                            style={styles.addNewShortcut}
                            onPress={() => {
                                setShowConfirmModal(false);
                                setSelectedOption('new');
                                router.push({
                                    pathname: '/body-measurement/add-details',
                                    params: {
                                        customerId: customer?.id,
                                        customerName: customer?.name,
                                        gender: customer?.gender || 'Male',
                                        phone: customer?.phone || '',
                                        email: customer?.email || '',
                                        address: customer?.address || '',
                                        status: customer?.statusLabel || 'New',
                                        returnTo: ORDER_FLOW_ROUTES.measurement,
                                    },
                                });
                            }}
                        >
                            <Ionicons name="add" size={20} color={Colors.primary} />
                            <Text style={styles.addNewShortcutText}>Add a new measurement</Text>
                        </TouchableOpacity>
                    </ScrollView>
                    <View style={styles.modalFooter}>
                        <PrimaryButton
                            title="Confirm"
                            onPress={() => {
                                setSelectedMeasurement({
                                    id: savedMeasurementId,
                                    measurements: effectiveMeasurements,
                                });
                                setShowConfirmModal(false);
                                router.push({
                                    pathname: ORDER_FLOW_ROUTES.timeline,
                                    params: getCustomerRouteParams(customer),
                                });
                            }}
                        />
                    </View>
                </View>
            </BottomSheetModal>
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
    label: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
        marginBottom: 24,
    },
    optionCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        backgroundColor: Colors.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 16,
    },
    selectedCard: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    unitToggle: {
        flexDirection: 'row',
        backgroundColor: '#F3F4F6',
        borderRadius: 20,
        padding: 4,
        marginBottom: 24,
    },
    unitBtn: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: 16,
    },
    unitBtnActive: {
        backgroundColor: Colors.white,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    unitText: {
        fontSize: 12,
        color: Colors.textSecondary,
        fontWeight: Typography.weights.medium,
    },
    unitTextActive: {
        color: Colors.text,
        fontWeight: Typography.weights.bold,
    },
    optionInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    optionIconBox: {
        width: 48,
        height: 48,
        borderRadius: 8,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    optionText: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    selectedText: {
        color: Colors.white,
    },
    savedMeasurementNote: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: -4,
        marginBottom: 20,
    },
    savedMeasurementNoteText: {
        fontSize: 12,
        color: '#78716C',
    },
    loadingWrap: {
        marginTop: 24,
        alignItems: 'center',
    },
    footer: {
        padding: 24,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    modalContainer: {
        backgroundColor: Colors.white,
        maxHeight: '80%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 24,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
    },
    modalScroll: {
        maxHeight: 420,
    },
    modalScrollContent: {
        padding: 24,
        paddingBottom: 8,
    },
    dataBlock: {
        marginBottom: 32,
    },
    blockTitle: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        textTransform: 'uppercase',
        marginBottom: 16,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    gridItem: {
        width: '48%',
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    gridLabel: {
        fontSize: 10,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    gridValue: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    addNewShortcut: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        marginBottom: 40,
    },
    addNewShortcutText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
        marginLeft: 8,
    },
    modalFooter: {
        padding: 24,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    }
});
