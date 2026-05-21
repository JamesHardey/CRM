import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

import { useCreateCustomerMeasurements } from '../../src/hooks/useCustomers';
import { useToast } from '../../src/components/Toast';
import { useOrderStore } from '../../src/stores/order.store';
import { useMeasurementFields, useMeasurements } from '../../src/hooks/useMeasurements';
import {
    getMeasurementFieldsByGender,
    groupMeasurementFields,
} from '../../src/utils/measurement-fields';
import { goBackWithFallback } from '../../src/utils/flow-navigation';
import { inchToCm, cmToInch } from '../../src/utils/measurement';

export default function AddMeasurementDetailsScreen() {
    const router = useRouter();
    const { customerId, customerName, gender, phone, email, address, status, returnTo } = useLocalSearchParams();
    const { showToast } = useToast();
    const { setMeasurementType, setSelectedMeasurement } = useOrderStore();
    const resolvedCustomerId = typeof customerId === 'string' ? customerId : '';
    const resolvedCustomerName = typeof customerName === 'string' ? customerName : 'Customer';
    const resolvedGender = typeof gender === 'string' ? gender : 'Female';
    const resolvedPhone = typeof phone === 'string' ? phone : '';
    const resolvedEmail = typeof email === 'string' ? email : '';
    const resolvedAddress = typeof address === 'string' ? address : '';
    const resolvedStatus = typeof status === 'string' ? status : 'New';
    const [unit, setUnit] = useState<'inch' | 'cm'>('inch');
    const [sections, setSections] = useState({
        upper: true,
        mid: false,
        lower: false,
    });
    
    const [measurements, setMeasurements] = useState<Record<string, string>>({});
    const [customName, setCustomName] = useState('');
    const [customValue, setCustomValue] = useState('');
    const createMutation = useCreateCustomerMeasurements();
    const { data: savedMeasurementsData } = useMeasurements(
        resolvedCustomerId ? { customerId: resolvedCustomerId, limit: '1' } : undefined,
    );
    const { data: measurementFieldsData } = useMeasurementFields(
        resolvedGender.toLowerCase(),
    );
    const latestSavedMeasurement = savedMeasurementsData?.measurements?.[0]?.measurements || {};
    const groupedFields = groupMeasurementFields(
        getMeasurementFieldsByGender(
            measurementFieldsData?.fields,
            resolvedGender,
        ),
        measurements,
    );
    const isValidMeasurementValue = (value: string) => /^\d+(\.\d+)?$/.test(value.trim());

    useEffect(() => {
        if (Object.keys(measurements).length === 0 && Object.keys(latestSavedMeasurement).length > 0) {
            const stringified: Record<string, string> = Object.entries(latestSavedMeasurement).reduce(
                (acc, [key, value]) => ({
                    ...acc,
                    [key]: value !== null && value !== undefined ? String(value) : '',
                }),
                {}
            );
            setMeasurements(stringified);
        }
    }, [latestSavedMeasurement, measurements]);
    const handleCustomValueChange = (value: string) => {
        if (value && !/^\d*\.?\d*$/.test(value)) {
            showToast({
                message: 'Custom measurement must be a number only.',
                type: 'error',
            });
            return;
        }

        setCustomValue(value);
    };

    const handleMeasurementChange = (key: string, value: string) => {
        if (value && !/^\d*\.?\d*$/.test(value)) {
            showToast({
                message: `${key} must be a number only.`,
                type: 'error',
            });
            return;
        }

        setMeasurements(prev => ({ ...prev, [key]: value }));
    };

    const handleUnitChange = (newUnit: 'inch' | 'cm') => {
        if (newUnit === unit) return;

        const convertedMeasurements = Object.entries(measurements).reduce<Record<string, string>>((acc, [key, value]) => {
            if (value && !isNaN(parseFloat(value))) {
                acc[key] = String(newUnit === 'cm' ? inchToCm(value) : cmToInch(value));
            } else {
                acc[key] = value;
            }
            return acc;
        }, {});

        setUnit(newUnit);
        setMeasurements(convertedMeasurements);

        // Also convert custom value if present
        if (customValue && !isNaN(parseFloat(customValue))) {
            setCustomValue(newUnit === 'cm' ? inchToCm(customValue) : cmToInch(customValue));
        }
    };

    const handleAddCustom = () => {
        if (customName.trim() && customValue.trim()) {
            if (!isValidMeasurementValue(customValue)) {
                showToast({
                    message: `${customName.trim()} must be a valid number.`,
                    type: 'error',
                });
                return;
            }

            handleMeasurementChange(customName.trim(), customValue.trim());
            setCustomName('');
            setCustomValue('');
        }
    };

    const handleSave = async () => {
        const normalizedMeasurements = Object.entries(measurements).reduce<Record<string, string>>((acc, [key, value]) => {
            const trimmedKey = key.trim();
            const trimmedValue = value.trim();

            if (trimmedKey && trimmedValue) {
                if (!isValidMeasurementValue(trimmedValue)) {
                    throw new Error(`${trimmedKey} must be a valid number.`);
                }
                acc[trimmedKey] = trimmedValue;
            }

            return acc;
        }, {});

        if (Object.keys(normalizedMeasurements).length === 0) {
            showToast({
                message: 'Add at least one measurement before saving.',
                type: 'error',
            });
            return;
        }

        try {
            const response = await createMutation.mutateAsync({
                customer: {
                    ...(resolvedCustomerId ? { id: resolvedCustomerId } : {}),
                    name: resolvedCustomerName,
                    phone: resolvedPhone,
                    email: resolvedEmail || undefined,
                    gender: resolvedGender.toLowerCase(),
                    address: resolvedAddress || undefined,
                    status: resolvedStatus.toLowerCase(),
                },
                measurements: normalizedMeasurements,
                unit: unit,
            });
            showToast({
                message: 'Measurements saved successfully.',
                type: 'success',
            });
            if (typeof returnTo === 'string' && returnTo) {
                setMeasurementType('saved');
                setSelectedMeasurement({
                    id:
                        response?.data?.measurement?.id ||
                        response?.measurement?.id ||
                        null,
                    measurements: normalizedMeasurements,
                });
                router.push({
                    pathname: '/orders/new-order/timeline-payment',
                    params: {
                        customerId: resolvedCustomerId,
                        customerName: resolvedCustomerName,
                        customerEmail: resolvedEmail,
                        customerPhone: resolvedPhone,
                        customerAddress: resolvedAddress,
                        customerGender: resolvedGender,
                        customerStatus: resolvedStatus,
                    },
                });
                return;
            }

            goBackWithFallback(router, '/body-measurement');
        } catch (e) {
            if (e instanceof Error && e.message.includes('must be a valid number')) {
                showToast({
                    message: e.message,
                    type: 'error',
                });
                return;
            }

            const message =
                axios.isAxiosError(e) && e.response?.data?.message
                    ? e.response.data.message
                    : 'Failed to save measurements.';

            showToast({
                message,
                type: 'error',
            });
        }
    };

    const toggleSection = (section: keyof typeof sections) => {
        setSections(prev => ({ ...prev, [section]: !prev[section] }));
    };

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Add Measurements" />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.content}>
                    {/* Unit Toggle */}
                    <View style={styles.unitToggle}>
                        <TouchableOpacity
                            style={[styles.unitBtn, unit === 'inch' && styles.unitBtnActive]}
                            onPress={() => handleUnitChange('inch')}
                        >
                            <Text style={[styles.unitText, unit === 'inch' && styles.unitTextActive]}>Inches (in)</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.unitBtn, unit === 'cm' && styles.unitBtnActive]}
                            onPress={() => handleUnitChange('cm')}
                        >
                            <Text style={[styles.unitText, unit === 'cm' && styles.unitTextActive]}>Centimeters (cm)</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Customer Info Bar */}
                    <View style={styles.customerBar}>
                        <Text style={styles.customerName}>{resolvedCustomerName}</Text>
                        <Text style={styles.customerGender}>{resolvedGender}</Text>
                    </View>

                    {/* Form Sections */}
                    <MeasurementSection
                        title="Upper Body"
                        isOpen={sections.upper}
                        onToggle={() => toggleSection('upper')}
                        fields={groupedFields.upper.map((field) => ({
                            label: field.label,
                            key: field.key,
                            placeholder: `e.g ${field.label}`,
                        }))}
                        values={measurements}
                        unit={unit}
                        onChange={handleMeasurementChange}
                    />

                    <MeasurementSection
                        title="Mid Body"
                        isOpen={sections.mid}
                        onToggle={() => toggleSection('mid')}
                        fields={groupedFields.mid.map((field) => ({
                            label: field.label,
                            key: field.key,
                            placeholder: `e.g ${field.label}`,
                        }))}
                        values={measurements}
                        unit={unit}
                        onChange={handleMeasurementChange}
                    />

                    <MeasurementSection
                        title="Lower Body"
                        isOpen={sections.lower}
                        onToggle={() => toggleSection('lower')}
                        fields={groupedFields.lower.map((field) => ({
                            label: field.label,
                            key: field.key,
                            placeholder: `e.g ${field.label}`,
                        }))}
                        values={measurements}
                        unit={unit}
                        onChange={handleMeasurementChange}
                    />

                    {/* Custom Measurement */}
                    <View style={styles.customSection}>
                        <Text style={styles.sectionTitle}>Custom Measurement</Text>
                        <View style={styles.customInputRow}>
                            <TextInput 
                                style={styles.customNameInput} 
                                placeholder="Measurement name (e.g Ankle)" 
                                value={customName}
                                onChangeText={setCustomName}
                            />
                            <View style={styles.customValueRow}>
                                <TextInput 
                                    style={styles.customValueInput} 
                                    placeholder="0.00" 
                                    keyboardType="numeric" 
                                    value={customValue}
                                    onChangeText={handleCustomValueChange}
                                />
                                <TouchableOpacity style={styles.addCustomBtn} onPress={handleAddCustom}>
                                    <Ionicons name="add" size={20} color={Colors.primary} />
                                    <Text style={styles.addCustomText}>Add</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                        
                        <View style={{ gap: 8, marginTop: 12 }}>
                        {groupedFields.custom
                            .filter((field, index, allFields) => allFields.findIndex((item) => item.key === field.key) === index)
                            .map((field) => (
                                <View key={field.key} style={styles.formGroup}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Text style={styles.formLabel}>{field.label}</Text>
                                        {measurements[field.key] ? (
                                            <TouchableOpacity
                                                onPress={() => {
                                                    const next = { ...measurements };
                                                    delete next[field.key];
                                                    setMeasurements(next);
                                                }}
                                            >
                                                <Text style={{ color: Colors.error, fontSize: 12 }}>Clear</Text>
                                            </TouchableOpacity>
                                        ) : null}
                                    </View>
                                    <View style={styles.inputWrapper}>
                                        <TextInput
                                            style={styles.formInput}
                                            placeholder={`e.g ${field.label}`}
                                            keyboardType="numeric"
                                            value={measurements[field.key] || ''}
                                            onChangeText={(val) => handleMeasurementChange(field.key, val)}
                                        />
                                        <Text style={styles.inputUnit}>{unit === 'inch' ? 'in' : 'cm'}</Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            <View style={styles.footer}>
                <PrimaryButton
                    title={createMutation.isPending ? "Saving..." : "Save Measurements"}
                    onPress={handleSave}
                    disabled={createMutation.isPending}
                />
            </View>
        </SafeAreaView>
    );
}

function MeasurementSection({ title, isOpen, onToggle, fields, values, unit, onChange }: { title: string, isOpen: boolean, onToggle: () => void, fields: Array<{ label: string; key: string; placeholder: string }>, values: Record<string, string>, unit: 'inch' | 'cm', onChange: (k: string, v: string) => void }) {
    const completedCount = fields.filter(f => values[f.key]).length;
    return (
        <View style={styles.sectionCard}>
            <TouchableOpacity style={styles.sectionHeader} onPress={onToggle}>
                <View>
                    <Text style={styles.sectionTitle}>{title}</Text>
                    <Text style={styles.sectionSubtitle}>{completedCount} of {fields.length} completed</Text>
                </View>
                <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.textSecondary} />
            </TouchableOpacity>

            {isOpen && (
                <View style={styles.sectionContent}>
                    {fields.map((field) => (
                        <View key={field.key} style={styles.formGroup}>
                            <Text style={styles.formLabel}>{field.label}</Text>
                            <View style={styles.inputWrapper}>
                                <TextInput
                                    style={styles.formInput}
                                    placeholder={field.placeholder}
                                    keyboardType="numeric"
                                    value={values[field.key] || ''}
                                    onChangeText={(val) => onChange(field.key, val)}
                                />
                                <Text style={styles.inputUnit}>{unit === 'inch' ? 'in' : 'cm'}</Text>
                            </View>
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    content: {
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    unitToggle: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 4,
        marginVertical: 16,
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
    customerBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#FFFEF0',
        padding: 16,
        borderRadius: 12,
        marginBottom: 24,
    },
    customerName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    customerGender: {
        fontSize: 12,
        color: '#D97706',
        fontWeight: Typography.weights.medium,
    },
    sectionCard: {
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        marginBottom: 16,
        overflow: 'hidden',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        backgroundColor: Colors.white,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    sectionSubtitle: {
        fontSize: 10,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    sectionContent: {
        padding: 16,
        paddingTop: 0,
        backgroundColor: Colors.white,
    },
    formGroup: {
        marginBottom: 16,
    },
    formLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 6,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        height: 44,
        paddingHorizontal: 12,
    },
    formInput: {
        flex: 1,
        fontSize: 14,
        color: Colors.text,
    },
    inputUnit: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    customSection: {
        marginTop: 8,
        gap: 12,
    },
    customInputRow: {
        gap: 12,
    },
    customNameInput: {
        height: 44,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        paddingHorizontal: 16,
        fontSize: 14,
    },
    customValueRow: {
        flexDirection: 'row',
        gap: 12,
    },
    customValueInput: {
        flex: 1,
        height: 44,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        paddingHorizontal: 16,
        fontSize: 14,
    },
    addCustomBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderWidth: 1,
        borderColor: Colors.primary,
        borderRadius: 22,
        paddingHorizontal: 16,
    },
    addCustomText: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: Typography.weights.bold,
    },
    footer: {
        paddingHorizontal: 24,
        paddingBottom: 40,
        backgroundColor: Colors.white,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
        paddingTop: 16,
    }
});
