import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../../src/components/AppHeader';
import { BottomSheetModal } from '../../src/components/BottomSheetModal';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { useInvoiceStore } from '../../src/stores/invoice.store';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { goBackWithFallback, INVOICE_FLOW_ROUTES } from '../../src/utils/flow-navigation';
import { formatCurrencyAmount } from '../../src/utils/currency';
import { formatNumericInput, normalizeNumericInput, parseNumericInput } from '../../src/utils/number-input';

type NewProductPayload = {
  name: string;
  description: string;
  quantity: string;
  unitPrice: string;
};

type AddProductModalProps = {
  visible: boolean;
  onClose: () => void;
  onAdd: (payload: NewProductPayload) => void;
};

type ShippingModalProps = {
  visible: boolean;
  onClose: () => void;
  value: number;
  onSave: (value: number) => void;
};

type VATModalProps = {
  visible: boolean;
  onClose: () => void;
  vat: number;
  onSave: (value: number) => void;
};

export default function AddProductsScreen() {
  const router = useRouter();
  const {
    items: products,
    addItem,
    removeItem,
    shipping,
    setShipping,
    vat,
    taxAmount,
    setVAT,
    subtotal,
    total,
    currency,
    order,
  } = useInvoiceStore();

  const [isAddModalVisible, setAddModalVisible] = useState(false);
  const [isShippingModalVisible, setShippingModalVisible] = useState(false);
  const [isVATModalVisible, setVATModalVisible] = useState(false);
  const isExistingOrderInvoice = Boolean(order);

  const handleAddProduct = (newProduct: NewProductPayload) => {
    addItem({
      name: newProduct.name || 'Custom Product',
      desc: newProduct.description || 'Standard Item',
      qty: parseNumericInput(newProduct.quantity, { allowDecimal: false }) || 1,
      amount: parseNumericInput(newProduct.unitPrice) || 0,
    });
    setAddModalVisible(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Add Products" onBack={() => goBackWithFallback(router, INVOICE_FLOW_ROUTES.entry)} />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>Products</Text>
          <TouchableOpacity
            onPress={() => router.push('/invoices/select-products')}
            disabled={isExistingOrderInvoice}
          >
            <Text style={[styles.selectText, isExistingOrderInvoice && styles.disabledText]}>
              Select Product {'>'}
            </Text>
          </TouchableOpacity>
        </View>

        {isExistingOrderInvoice ? (
          <View style={styles.lockedNotice}>
            <Ionicons name="lock-closed-outline" size={18} color={Colors.textSecondary} />
            <Text style={styles.lockedNoticeText}>
              Items, shipping, and tax are locked because this invoice is based on an existing order.
            </Text>
          </View>
        ) : null}

        {products.length === 0 ? (
          <TouchableOpacity
            style={[styles.emptyAddBtn, isExistingOrderInvoice && styles.disabledBox]}
            onPress={() => setAddModalVisible(true)}
            disabled={isExistingOrderInvoice}
          >
            <Ionicons name="add" size={20} color={isExistingOrderInvoice ? Colors.textSecondary : Colors.primary} />
            <Text style={[styles.emptyAddText, isExistingOrderInvoice && styles.disabledText]}>Add Product</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.productList}>
            {products.map((product) => (
              <View key={product.id} style={styles.productCard}>
                <View style={styles.productMain}>
                  <View>
                    <Text style={styles.productName}>{product.name}</Text>
                    <Text style={styles.productMeta}>
                      {product.qty} Product • {formatCurrencyAmount(product.amount, currency)}
                    </Text>
                  </View>
                  <View style={styles.productActions}>
                    <TouchableOpacity style={styles.actionBtn} disabled={isExistingOrderInvoice}>
                      <Ionicons
                        name="create-outline"
                        size={18}
                        color={isExistingOrderInvoice ? Colors.border : Colors.textSecondary}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => removeItem(product.id)}
                      disabled={isExistingOrderInvoice}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={isExistingOrderInvoice ? Colors.border : Colors.error}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.productSubtotalRow}>
                  <Text style={styles.subtotalLabel}>Subtotal</Text>
                  <Text style={styles.subtotalValue}>
                    {formatCurrencyAmount(product.amount * product.qty, currency)}
                  </Text>
                </View>
              </View>
            ))}

            <TouchableOpacity
              style={[styles.addMoreBtn, isExistingOrderInvoice && styles.disabledBox]}
              onPress={() => setAddModalVisible(true)}
              disabled={isExistingOrderInvoice}
            >
              <Ionicons name="add" size={20} color={isExistingOrderInvoice ? Colors.textSecondary : Colors.primary} />
              <Text style={[styles.addMoreText, isExistingOrderInvoice && styles.disabledText]}>Add Product</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.summarySection}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>{formatCurrencyAmount(subtotal, currency)}</Text>
          </View>

          <Text style={styles.additionalTitle}>Additional Charges</Text>

          <TouchableOpacity
            style={[styles.additionalItem, isExistingOrderInvoice && styles.disabledBox]}
            onPress={() => setShippingModalVisible(true)}
            disabled={isExistingOrderInvoice}
          >
            <View>
              <Text style={styles.additionalLabel}>Shipping & Handling</Text>
              <Text style={styles.additionalValue}>
                {formatCurrencyAmount(shipping, currency)}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={isExistingOrderInvoice ? Colors.border : Colors.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.additionalItem, isExistingOrderInvoice && styles.disabledBox]}
            onPress={() => setVATModalVisible(true)}
            disabled={isExistingOrderInvoice}
          >
            <View>
              <Text style={styles.additionalLabel}>VAT ({vat}%)</Text>
              <Text style={styles.additionalValue}>
                {formatCurrencyAmount(taxAmount, currency)}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={isExistingOrderInvoice ? Colors.border : Colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatCurrencyAmount(total, currency)}</Text>
        </View>
        <PrimaryButton
          title="Continue"
          onPress={() =>
            router.push({
              pathname: INVOICE_FLOW_ROUTES.customer,
              params: { returnTo: INVOICE_FLOW_ROUTES.products },
            })
          }
        />
      </View>

      <AddProductModal
        visible={isAddModalVisible}
        onClose={() => setAddModalVisible(false)}
        onAdd={handleAddProduct}
      />

      <ShippingModal
        visible={isShippingModalVisible}
        onClose={() => setShippingModalVisible(false)}
        value={shipping}
        onSave={setShipping}
      />

      <VATModal
        visible={isVATModalVisible}
        onClose={() => setVATModalVisible(false)}
        vat={vat}
        onSave={setVAT}
      />
    </SafeAreaView>
  );
}

function AddProductModal({
  visible,
  onClose,
  onAdd,
}: AddProductModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');

  const subtotal =
    (parseNumericInput(quantity, { allowDecimal: false }) || 0) * (parseNumericInput(unitPrice) || 0);

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContent}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Products</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Product name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Wedding gown"
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Description (optional)</Text>
              <TextInput
                style={[
                  styles.input,
                  { height: 100, textAlignVertical: 'top', paddingTop: 12 },
                ]}
                placeholder="Product description"
                multiline
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <View style={styles.rowInputs}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={styles.label}>Quantity</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  keyboardType="numeric"
                  value={quantity}
                  onChangeText={(value) => setQuantity(normalizeNumericInput(value, { allowDecimal: false }))}
                />
              </View>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={styles.label}>Unit Price ($)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0.00"
                  keyboardType="numeric"
                  value={unitPrice}
                  onChangeText={(value) => setUnitPrice(formatNumericInput(value))}
                />
              </View>
            </View>

            <View style={styles.modalSubtotal}>
              <Text style={styles.modalSubtotalLabel}>Subtotal:</Text>
              <Text style={styles.modalSubtotalValue}>${subtotal.toLocaleString()}</Text>
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <PrimaryButton
              title="Add Product"
              onPress={() =>
                onAdd({ name, description, quantity, unitPrice })
              }
            />
          </View>
        </KeyboardAvoidingView>
    </BottomSheetModal>
  );
}

function ShippingModal({
  visible,
  onClose,
  value,
  onSave,
}: ShippingModalProps) {
  const [tempValue, setTempValue] = useState(formatNumericInput(value.toString()));

  React.useEffect(() => {
    if (visible) {
      setTempValue(formatNumericInput(value.toString()));
    }
  }, [value, visible]);

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
        <View style={styles.centerModalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Shipping & Handling</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Cost ($)</Text>
              <TextInput
                style={styles.input}
                value={tempValue}
                onChangeText={(nextValue) => setTempValue(formatNumericInput(nextValue))}
                keyboardType="numeric"
                placeholder="0.00"
              />
            </View>
          </View>

          <View style={styles.modalFooter}>
            <PrimaryButton
              title="Add"
              onPress={() => {
                onSave(parseNumericInput(tempValue) || 0);
                onClose();
              }}
            />
          </View>
        </View>
    </BottomSheetModal>
  );
}

function VATModal({ visible, onClose, vat, onSave }: VATModalProps) {
  const [value, setValue] = useState(vat.toString());

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
        <View style={styles.centerModalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>VAT (Value Added Tax)</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>VAT (%)</Text>
              <TextInput
                style={styles.input}
                value={value}
                onChangeText={setValue}
                keyboardType="numeric"
                placeholder="0.00"
              />
            </View>
          </View>

          <View style={styles.modalFooter}>
            <PrimaryButton
              title="Add"
              onPress={() => {
                onSave(parseFloat(value) || 0);
                onClose();
              }}
            />
          </View>
        </View>
    </BottomSheetModal>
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
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  selectText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: Typography.weights.medium,
  },
  disabledText: {
    color: Colors.textSecondary,
  },
  lockedNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  lockedNoticeText: {
    flex: 1,
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  emptyAddBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    borderStyle: "dashed",
    marginBottom: 32,
  },
  emptyAddText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: Typography.weights.bold,
  },
  productList: {
    marginBottom: 32,
  },
  productCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  productMain: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  productName: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 4,
  },
  productMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  productActions: {
    flexDirection: "row",
    gap: 12,
  },
  actionBtn: {
    padding: 4,
  },
  productSubtotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#FFFFFF",
  },
  subtotalLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  subtotalValue: {
    fontSize: 16,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  addMoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 24,
  },
  addMoreText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: Typography.weights.bold,
  },
  summarySection: {
    gap: 16,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF",
  },
  summaryLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  additionalTitle: {
    fontSize: 14,
    fontWeight: Typography.weights.medium,
    color: Colors.textSecondary,
    marginTop: 8,
  },
  additionalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF",
  },
  disabledBox: {
    opacity: 0.55,
  },
  additionalLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  additionalValue: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  footer: {
    padding: 24,
    paddingBottom: 40,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  modalContent: {
    backgroundColor: Colors.white,
    paddingHorizontal: 24,
    maxHeight: "90%",
  },
  centerModalContent: {
    backgroundColor: Colors.white,
    paddingHorizontal: 24,
    paddingBottom: 24,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  modalBody: {
    paddingTop: 8,
  },
  formGroup: {
    gap: 8,
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: Typography.weights.medium,
    color: Colors.text,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  rowInputs: {
    flexDirection: "row",
    gap: 12,
  },
  modalSubtotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#F0F9FF",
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
    paddingVertical: 24,
  },
  vatTypeRow: {
    flexDirection: "row",
    gap: 24,
    marginBottom: 20,
  },
  vatTypeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  vatTypeBtnActive: {
    backgroundColor: "#FEFCE8",
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  vatTypeText: {
    fontSize: 14,
    color: Colors.text,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  radioActive: {
    borderColor: "#D97706",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#D97706",
  },
});
