import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Modal, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useMeasurements } from '../../src/hooks/useMeasurements';
import { SkeletonList } from '../../src/components/Skeleton';
import { AccessRestrictedState } from '../../src/components/AccessRestrictedState';
import { useFeatureAccess } from '../../src/hooks/useFeatureAccess';
import { goBackWithFallback } from '../../src/utils/flow-navigation';

export default function BodyMeasurementScreen() {
    const router = useRouter();
    const {
        user,
        permissionsLoading,
        isBusinessOwner,
        canViewMeasurements,
        canCreateMeasurements,
    } = useFeatureAccess();
    const { data: measurementsData, isLoading, refetch, isRefetching } = useMeasurements(undefined, canViewMeasurements);
    const [isTypeModalVisible, setTypeModalVisible] = useState(false);

    const measurements = measurementsData?.measurements || [];
    const [selectedType, setSelectedType] = useState<'manual' | 'auto' | null>(null);

    const handleAddMeasurement = () => {
        setTypeModalVisible(true);
    };

    const handleSelectType = (type: 'manual' | 'auto') => {
        setSelectedType(type);
    };

    const handleProceed = () => {
        setTypeModalVisible(false);
        if (selectedType === 'manual') {
            router.push('/body-measurement/select-customer');
        }
        // Auto logic would go here
    };

    const renderEmptyState = () => (
        <View style={styles.emptyState}>
            <View style={styles.illustrationPlaceholder}>
                <Ionicons name="body-outline" size={100} color={Colors.primary} />
                <View style={styles.flareCircle} />
            </View>
            <Text style={styles.emptyTitle}>No measurements recorded</Text>
            <Text style={styles.emptySubtitle}>
                Add body measurements so you can deliver perfect fittings every time.
            </Text>
            {canCreateMeasurements ? (
                <PrimaryButton
                    title="+ Add Measurement"
                    onPress={handleAddMeasurement}
                    style={styles.addBtn}
                />
            ) : null}
        </View>
    );

    const renderItem = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={styles.measurementItem}
            onPress={() => router.push(`/body-measurement/${item.id}`)}
        >
            <View style={styles.measurementLeft}>
                <View style={styles.profileCircle}>
                    <Ionicons name="person" size={20} color={Colors.primary} />
                </View>
                <View>
                    <Text style={styles.customerName}>{item.customer?.name || 'Unknown Customer'}</Text>
                    <Text style={styles.measurementMeta}>
                        {item.customer?.gender || 'N/A'} • <Text style={styles.typeTag}>MANUAL ENTRY</Text>
                    </Text>
                </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.border} />
        </TouchableOpacity>
    );

    if (user && permissionsLoading && !isBusinessOwner) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Body Measurement" onBack={() => goBackWithFallback(router, '/(tabs)')} />
                <View style={styles.loadingWrap}>
                    <SkeletonList count={5} withAvatar />
                </View>
            </SafeAreaView>
        );
    }

    if (user && !canViewMeasurements) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Body Measurement" onBack={() => goBackWithFallback(router, '/(tabs)')} />
                <AccessRestrictedState
                    title="Body measurements"
                    message="Capture and review customer measurements from this page when your role includes measurement access."
                    icon="body-outline"
                    actionLabel="Back to Home"
                    onActionPress={() => goBackWithFallback(router, '/(tabs)')}
                />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Body Measurement" />

            <View style={styles.content}>
                {isLoading ? (
                    <SkeletonList count={5} withAvatar />
                ) : measurements.length === 0 ? renderEmptyState() : (
                    <FlatList
                        data={measurements}
                        renderItem={renderItem}
                        keyExtractor={item => item.id}
                        contentContainerStyle={styles.listContainer}
                        refreshing={isRefetching}
                        onRefresh={refetch}
                    />
                )}
            </View>

            {(!isLoading && measurements.length > 0 && canCreateMeasurements) && (
                <TouchableOpacity style={styles.fab} onPress={handleAddMeasurement}>
                    <Ionicons name="add" size={30} color={Colors.white} />
                </TouchableOpacity>
            )}

            {/* Measurement Type Modal */}
            <Modal
                visible={isTypeModalVisible}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setTypeModalVisible(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setTypeModalVisible(false)}
                >
                    <Pressable style={styles.modalContent} onPress={e => e.stopPropagation()}>
                        <View style={styles.modalHandle} />
                        <Text style={styles.modalTitle}>Measurement Type</Text>

                        <View style={styles.optionsContainer}>
                            <TouchableOpacity
                                style={[styles.optionItem, selectedType === 'manual' && styles.optionSelected]}
                                onPress={() => handleSelectType('manual')}
                            >
                                <View style={styles.radioContainer}>
                                    <View style={[styles.radio, selectedType === 'manual' && styles.radioActive]}>
                                        {selectedType === 'manual' && <View style={styles.radioInner} />}
                                    </View>
                                </View>
                                <View style={styles.optionText}>
                                    <Text style={styles.optionTitle}>Manual Measurement</Text>
                                    <Text style={styles.optionSubtitle}>Add measurement on the go</Text>
                                </View>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.optionItem, selectedType === 'auto' && styles.optionSelected, styles.disabledOption]}
                                onPress={() => handleSelectType('auto')}
                                disabled
                            >
                                <View style={styles.radioContainer}>
                                    <View style={[styles.radio, selectedType === 'auto' && styles.radioActive]}>
                                        {selectedType === 'auto' && <View style={styles.radioInner} />}
                                    </View>
                                </View>
                                <View style={styles.optionText}>
                                    <Text style={styles.optionTitle}>Auto Body Measurement</Text>
                                    <Text style={styles.optionSubtitle}>Let our AI handle the job for you</Text>
                                </View>
                                <View style={styles.comingSoonBadge}>
                                    <Text style={styles.comingSoonText}>COMING SOON</Text>
                                </View>
                            </TouchableOpacity>
                        </View>

                        <PrimaryButton
                            title="Add Measurements"
                            onPress={handleProceed}
                            disabled={!selectedType}
                            style={styles.modalBtn}
                        />
                    </Pressable>
                </Pressable>
            </Modal>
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
    },
    loadingWrap: {
        flex: 1,
        padding: 24,
    },
    emptyState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
    },
    illustrationPlaceholder: {
        marginBottom: 32,
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
    },
    flareCircle: {
        position: 'absolute',
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: '#F0FAFF',
        zIndex: -1,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 12,
        textAlign: 'center',
    },
    emptySubtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 40,
    },
    addBtn: {
        width: 'auto',
        paddingHorizontal: 24,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    listContainer: {
        padding: 24,
    },
    measurementItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    measurementLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    profileCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#EFF6FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    customerName: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    measurementMeta: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    typeTag: {
        color: Colors.primary,
        fontWeight: Typography.weights.medium,
        fontSize: 10,
    },
    fab: {
        position: 'absolute',
        right: 24,
        bottom: 40,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingTop: 12,
    },
    modalHandle: {
        width: 40,
        height: 4,
        backgroundColor: Colors.border,
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 24,
    },
    optionsContainer: {
        gap: 16,
        marginBottom: 32,
    },
    optionItem: {
        flexDirection: 'row',
        padding: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        alignItems: 'center',
        gap: 12,
    },
    optionSelected: {
        borderColor: Colors.primary,
        backgroundColor: '#F0FAFF',
    },
    disabledOption: {
        opacity: 0.6,
        backgroundColor: Colors.grayLight,
    },
    radioContainer: {
        width: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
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
        borderColor: Colors.primary,
    },
    radioInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: Colors.primary,
    },
    optionText: {
        flex: 1,
    },
    optionTitle: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    optionSubtitle: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    comingSoonBadge: {
        backgroundColor: '#FEF3C7',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    comingSoonText: {
        fontSize: 8,
        fontWeight: Typography.weights.bold,
        color: '#D97706',
    },
    modalBtn: {
        marginBottom: 20,
    }
});
