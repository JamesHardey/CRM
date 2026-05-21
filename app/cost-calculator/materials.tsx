import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useCostCalculatorStore, CostItem } from '../../src/stores/cost-calculator.store';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { formatCurrencyAmount } from '../../src/utils/currency';
import { formatNumericInput, normalizeNumericInput, parseNumericInput } from '../../src/utils/number-input';

const CATEGORIES = [
    "Fabric & Main Materials",
    "Sewing Essentials",
    "Embellishments & Decorative Materials",
    "Cutting & Measuring Tools",
    "Sewing Tools & Equipment",
    "Stitching & Holding Accessories",
    "Support & Reinforcement Materials",
    "Packaging & Labeling Materials",
];

const QUICK_ITEMS: Record<string, string[]> = {
    "Fabric & Main Materials": ["Fabric", "Lining", "Gum stay", "Net"],
    "Sewing Essentials": ["Thread", "Zippers", "Button", "Hooks & loop tape", "Machine oil"],
    "Embellishments & Decorative Materials": ["Beads", "Rhinestones", "Embroidery thread", "Lace trims"],
    "Cutting & Measuring Tools": ["Ruler", "Measuring tape", "Paper scissors"],
    "Sewing Tools & Equipment": ["Sewing machine", "Iron", "Cutting mat", "Rotary cutter"],
    "Stitching & Holding Accessories": ["Pins", "Needles", "Machine needles", "Safety pins"],
    "Support & Reinforcement Materials": ["Interfacing", "Boning", "Shoulder pads", "Elastic"],
    "Packaging & Labeling Materials": ["Bags", "Labels", "Tissue paper", "Boxes"],
};

export default function MaterialsScreen() {
    const router = useRouter();
    const { currentCalculation, addItem, removeItem, updateItem } = useCostCalculatorStore();
    const { currentCurrency } = useCurrencyStore();
    
    const [expandedCategories, setExpandedCategories] = useState<string[]>([CATEGORIES[0]]);
    const [isModalVisible, setModalVisible] = useState(false);
    const [activeSection, setActiveSection] = useState<string | null>(null);

    const toggleCategory = (category: string) => {
        setExpandedCategories(prev => 
            prev.includes(category) ? prev.filter(c => c !== category) : [...prev, category]
        );
    };

    const openAddModal = (category: string) => {
        setActiveSection(category);
        setModalVisible(true);
    };

    const getCategoryTotal = (category: string) => {
        return currentCalculation.items
            .filter(item => item.category === category)
            .reduce((acc, item) => acc + (item.cost * item.quantity), 0);
    };

    const grandTotal = currentCalculation.items.reduce((acc, item) => acc + (item.cost * item.quantity), 0);

    const handleAddQuickItem = (name: string, category: string) => {
        addItem({
            name,
            cost: 0,
            quantity: 1,
            category,
            unit: name.toLowerCase().includes('fabric') ? 'Yard' : 'Piece'
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Materials" />

            <ScrollView contentContainerStyle={styles.content}>
                {CATEGORIES.map(category => {
                    const isOpen = expandedCategories.includes(category);
                    const categoryItems = currentCalculation.items.filter(i => i.category === category);
                    const catTotal = getCategoryTotal(category);

                    return (
                        <View key={category} style={styles.sectionCard}>
                            <TouchableOpacity
                                style={styles.sectionHeader}
                                onPress={() => toggleCategory(category)}
                            >
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.sectionTitle}>{category}</Text>
                                    <Text style={styles.sectionSubtitle}>
                                        {categoryItems.length} Products • {formatCurrencyAmount(catTotal, currentCurrency)}
                                    </Text>
                                </View>
                                <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.textSecondary} />
                            </TouchableOpacity>

                            {isOpen && (
                                <View style={styles.sectionContent}>
                                    <View style={styles.quickItemsGrid}>
                                        {QUICK_ITEMS[category]?.map(itemName => (
                                            <TouchableOpacity
                                                key={itemName}
                                                style={styles.quickItemBtn}
                                                onPress={() => handleAddQuickItem(itemName, category)}
                                            >
                                                <Text style={styles.quickItemText}>+ {itemName}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>

                                    {categoryItems.map(item => (
                                        <View key={item.id} style={styles.materialItem}>
                                            <View style={styles.materialHeader}>
                                                <TextInput
                                                    style={styles.materialNameInput}
                                                    value={item.name}
                                                    onChangeText={(text) => updateItem(item.id, { name: text })}
                                                    placeholder="Item Name"
                                                />
                                                <TouchableOpacity onPress={() => removeItem(item.id)}>
                                                    <Ionicons name="trash-outline" size={18} color={Colors.error} />
                                                </TouchableOpacity>
                                            </View>
                                            
                                            <View style={styles.inputRow}>
                                                <View style={styles.inputGroup}>
                                                    <Text style={styles.inputLabel}>Cost per {item.unit || 'unit'}</Text>
                                                    <TextInput
                                                        style={styles.smallInput}
                                                        keyboardType="numeric"
                                                        value={item.cost === 0 ? '' : formatNumericInput(item.cost.toString())}
                                                        onChangeText={(text) => updateItem(item.id, { cost: parseNumericInput(text) || 0 })}
                                                        placeholder="0.00"
                                                    />
                                                </View>
                                                <View style={styles.inputGroup}>
                                                    <Text style={styles.inputLabel}>Quantity</Text>
                                                    <TextInput
                                                        style={styles.smallInput}
                                                        keyboardType="numeric"
                                                        value={item.quantity.toString()}
                                                        onChangeText={(text) => updateItem(item.id, { quantity: parseFloat(text) || 0 })}
                                                        placeholder="0"
                                                    />
                                                </View>
                                            </View>

                                            <View style={styles.subtotalRow}>
                                                <Text style={styles.subtotalLabel}>Subtotal:</Text>
                                                <Text style={styles.subtotalValue}>
                                                    {formatCurrencyAmount(item.cost * item.quantity, currentCurrency)}
                                                </Text>
                                            </View>
                                        </View>
                                    ))}

                                    <TouchableOpacity
                                        style={styles.addBtn}
                                        onPress={() => openAddModal(category)}
                                    >
                                        <Ionicons name="add" size={20} color={Colors.primary} />
                                        <Text style={styles.addBtnText}>Add Custom Item</Text>
                                    </TouchableOpacity>

                                    {categoryItems.length > 0 && (
                                        <View style={styles.sectionFooter}>
                                            <Text style={styles.sectionTotalLabel}>Section Total:</Text>
                                            <Text style={styles.sectionTotalValue}>
                                                {formatCurrencyAmount(catTotal, currentCurrency)}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                            )}
                        </View>
                    );
                })}
            </ScrollView>

            <View style={styles.footer}>
                <View style={styles.grandTotalRow}>
                    <Text style={styles.grandTotalLabel}>Materials Total:</Text>
                    <Text style={styles.grandTotalValue}>
                        {formatCurrencyAmount(grandTotal, currentCurrency)}
                    </Text>
                </View>
                <PrimaryButton
                    title="Continue"
                    onPress={() => router.replace('/cost-calculator/additional-costs')}
                />
            </View>

            <AddMaterialModal
                visible={isModalVisible}
                category={activeSection || ''}
                onClose={() => setModalVisible(false)}
                onAdd={(item) => {
                    addItem(item);
                    setModalVisible(false);
                }}
            />
        </SafeAreaView>
    );
}

function AddMaterialModal({ visible, category, onClose, onAdd }: { visible: boolean, category: string, onClose: () => void, onAdd: (item: Omit<CostItem, 'id'>) => void }) {
    const [name, setName] = useState('');
    const [unit, setUnit] = useState('Piece');
    const [cost, setCost] = useState('');
    const [quantity, setQuantity] = useState('1');

    const handleAdd = () => {
        if (!name) return;
        onAdd({
            name,
            category,
            unit,
            cost: parseNumericInput(cost) || 0,
            quantity: parseNumericInput(normalizeNumericInput(quantity)) || 0
        });
        // Reset
        setName('');
        setCost('');
        setQuantity('1');
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalContent}
                >
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Add to {category}</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color={Colors.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.modalBody}>
                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Product name</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. Silk Fabric, Buttons, Lace"
                                value={name}
                                onChangeText={setName}
                            />
                        </View>

                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Unit Type</Text>
                            <View style={styles.unitGrid}>
                                {['Meter', 'Yard', 'Piece', 'Pair', 'Pack'].map(type => (
                                    <TouchableOpacity
                                        key={type}
                                        style={[styles.unitBtn, unit === type && styles.unitBtnActive]}
                                        onPress={() => setUnit(type)}
                                    >
                                        <Text style={[styles.unitText, unit === type && styles.unitTextActive]}>{type}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Cost per unit</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="0.00"
                                keyboardType="numeric"
                                value={cost}
                                onChangeText={(text) => setCost(formatNumericInput(text))}
                            />
                        </View>

                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Quantity</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="0"
                                keyboardType="numeric"
                                value={quantity}
                                onChangeText={(text) => setQuantity(normalizeNumericInput(text))}
                            />
                        </View>

                        <View style={styles.modalSubtotalContainer}>
                            <Text style={styles.modalSubtotalLabel}>Item Subtotal:</Text>
                            <Text style={styles.modalSubtotalValue}>
                                {(parseNumericInput(cost) || 0) * (parseNumericInput(normalizeNumericInput(quantity)) || 0)}
                            </Text>
                        </View>
                    </ScrollView>

                    <View style={styles.modalFooter}>
                        <PrimaryButton title="Add Item" onPress={handleAdd} disabled={!name} />
                    </View>
                </KeyboardAvoidingView>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    content: {
        padding: 24,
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
    quickItemsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 16,
    },
    quickItemBtn: {
        paddingVertical: 6,
        paddingHorizontal: 10,
        backgroundColor: '#F9FAFB',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    quickItemText: {
        fontSize: 11,
        color: Colors.text,
    },
    materialItem: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        padding: 12,
        marginBottom: 12,
    },
    materialHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    materialNameInput: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
        flex: 1,
        padding: 0,
    },
    inputRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 8,
    },
    inputGroup: {
        flex: 1,
    },
    inputLabel: {
        fontSize: 10,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    smallInput: {
        height: 36,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 6,
        paddingHorizontal: 8,
        fontSize: 14,
    },
    subtotalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
    },
    subtotalLabel: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    subtotalValue: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    addBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 40,
        borderWidth: 1,
        borderColor: Colors.primary,
        borderRadius: 20,
        marginTop: 4,
    },
    addBtnText: {
        fontSize: 13,
        color: Colors.primary,
        fontWeight: Typography.weights.bold,
    },
    sectionFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 16,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#EFF6FF',
    },
    sectionTotalLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    sectionTotalValue: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    footer: {
        padding: 24,
        paddingBottom: 40,
        backgroundColor: Colors.white,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    grandTotalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    grandTotalLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    grandTotalValue: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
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
        color: Colors.text,
    },
    modalBody: {
        padding: 24,
    },
    formGroup: {
        marginBottom: 20,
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
    },
    unitGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    unitBtn: {
        flex: 1,
        minWidth: '30%',
        height: 44,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    unitBtnActive: {
        borderColor: '#FDE68A',
        backgroundColor: '#FFFBEB',
    },
    unitText: {
        fontSize: 13,
        color: Colors.textSecondary,
    },
    unitTextActive: {
        color: Colors.text,
        fontWeight: Typography.weights.bold,
    },
    modalSubtotalContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#F0F9FF',
        padding: 16,
        borderRadius: 12,
        marginTop: 8,
    },
    modalSubtotalLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    modalSubtotalValue: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    modalFooter: {
        padding: 24,
        paddingBottom: 40,
    }
});
