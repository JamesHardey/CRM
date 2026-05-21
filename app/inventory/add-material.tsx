import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import { AppHeader } from "../../src/components/AppHeader";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { BottomSheetModal } from "../../src/components/BottomSheetModal";
import {
  useCreateMaterial,
  useMaterialCategories,
  useCreateCategory,
} from "../../src/hooks/useMaterialInventory";
import { useToast } from "../../src/components/Toast";
import { AccessRestrictedState } from "../../src/components/AccessRestrictedState";
import { useFeatureAccess } from "../../src/hooks/useFeatureAccess";
import { goBackWithFallback } from "../../src/utils/flow-navigation";

const DEFAULT_UNITS = ["Meters", "Yards", "Pieces", "Units"];

export default function AddMaterialScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const {
    user,
    permissionsLoading,
    isBusinessOwner,
    canCreateInventory,
  } = useFeatureAccess();
  const { mutate: createMaterial, isPending: isCreating } = useCreateMaterial();
  const { data: categories, isLoading: isLoadingCats } =
    useMaterialCategories(canCreateInventory);
  const { mutate: createCategory } = useCreateCategory();

  const [form, setForm] = useState({
    name: "",
    categoryId: "",
    categoryName: "Select category",
    fabricType: "",
    unit: "Units",
    initialQuantity: "0",
    reorderLevel: "0",
  });

  const [catModalVisible, setCatModalVisible] = useState(false);
  const [unitModalVisible, setUnitModalVisible] = useState(false);
  const [isAddingNewCat, setIsAddingNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [isAddingCustomUnit, setIsAddingCustomUnit] = useState(false);
  const [customUnit, setCustomUnit] = useState("");

  if (user && permissionsLoading && !isBusinessOwner) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Add Material" onBack={() => goBackWithFallback(router, "/inventory")} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (user && !canCreateInventory) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Add Material" onBack={() => goBackWithFallback(router, "/inventory")} />
        <AccessRestrictedState
          title="Inventory updates"
          message="Adding materials and stock records is available when your role includes inventory create access."
          icon="add-circle-outline"
          actionLabel="Back to Inventory"
          onActionPress={() => goBackWithFallback(router, "/inventory")}
        />
      </SafeAreaView>
    );
  }

  const handleSave = () => {
    const stock = parseFloat(form.initialQuantity);
    const reorderLevel = parseFloat(form.reorderLevel);

    if (!Number.isFinite(stock) || stock < 0) {
      showToast({ message: "Enter a valid initial quantity.", type: "error" });
      return;
    }

    if (!Number.isFinite(reorderLevel) || reorderLevel < 0) {
      showToast({ message: "Enter a valid reorder level.", type: "error" });
      return;
    }

    createMaterial(
      {
        name: form.name,
        categoryId: form.categoryId,
        fabricType: form.fabricType || null,
        unit: form.unit,
        stock,
        reorderLevel,
      },
      {
        onSuccess: () => {
          router.replace("/inventory");
        },
      },
    );
  };

  const handleCreateCategory = () => {
    if (!newCatName.trim()) return;
    createCategory(newCatName, {
      onSuccess: (newCat: any) => {
        setForm({ ...form, categoryId: newCat.id, categoryName: newCat.name });
        setIsAddingNewCat(false);
        setNewCatName("");
        setCatModalVisible(false);
      },
      onError: () => {
        setCatModalVisible(false);
      },
    });
  };

  const handleSaveCustomUnit = () => {
    const nextUnit = customUnit.trim();
    if (!nextUnit) return;

    setForm({ ...form, unit: nextUnit });
    setCustomUnit("");
    setIsAddingCustomUnit(false);
    setUnitModalVisible(false);
  };

  const isFormValid = form.name.trim() && form.categoryId && form.unit.trim();

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Add Material" onBack={() => router.replace("/inventory")} />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.content} bounces={false}>
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Material Category</Text>
              <TouchableOpacity
                style={styles.selector}
                onPress={() => setCatModalVisible(true)}
              >
                <Text
                  style={[
                    styles.selectorText,
                    form.categoryId === "" && { color: Colors.textSecondary },
                  ]}
                >
                  {form.categoryName}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={Colors.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Material Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g Fabric"
                value={form.name}
                onChangeText={(val) => setForm({ ...form, name: val })}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Fabric Type</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g Silk, Cotton"
                value={form.fabricType}
                onChangeText={(val) => setForm({ ...form, fabricType: val })}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Unit of Measurement</Text>
              <TouchableOpacity
                style={styles.selector}
                onPress={() => setUnitModalVisible(true)}
              >
                <Text style={styles.selectorText}>{form.unit}</Text>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={Colors.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>Initial Quantity</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  keyboardType="numeric"
                  value={form.initialQuantity}
                  onChangeText={(val) =>
                    setForm({ ...form, initialQuantity: val })
                  }
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>Reorder Level</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  keyboardType="numeric"
                  value={form.reorderLevel}
                  onChangeText={(val) =>
                    setForm({ ...form, reorderLevel: val })
                  }
                />
              </View>
            </View>
            <View style={styles.infoRow}>
              <Ionicons
                name="information-circle-outline"
                size={16}
                color={Colors.textSecondary}
              />
              <Text style={styles.infoText}>
                You will be notified when stock drops below this amount.
              </Text>
            </View>
          </View>

          <View style={styles.footer}>
            <PrimaryButton
              title="Save Material"
              onPress={handleSave}
              loading={isCreating}
              disabled={!isFormValid || isCreating}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Category Modal */}
      <BottomSheetModal
        visible={catModalVisible}
        onClose={() => {
          setCatModalVisible(false);
          setIsAddingNewCat(false);
        }}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Material Category</Text>
            <TouchableOpacity onPress={() => setCatModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {isLoadingCats ? (
              <ActivityIndicator color={Colors.primary} />
            ) : (
              categories?.map((cat: any) => (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.listItem}
                  onPress={() => {
                    setForm({
                      ...form,
                      categoryId: cat.id,
                      categoryName: cat.name,
                    });
                    setCatModalVisible(false);
                  }}
                >
                  <Text style={styles.listItemText}>{cat.name}</Text>
                  <View
                    style={[
                      styles.radio,
                      form.categoryId === cat.id && styles.radioSelected,
                    ]}
                  >
                    {form.categoryId === cat.id && (
                      <View style={styles.radioInner} />
                    )}
                  </View>
                </TouchableOpacity>
              ))
            )}

            {!isAddingNewCat ? (
              <TouchableOpacity
                style={styles.addNewBtn}
                onPress={() => setIsAddingNewCat(true)}
              >
                <Text style={styles.addNewText}>Add new category</Text>
                <Ionicons
                  name="chevron-down"
                  size={16}
                  color={Colors.primary}
                />
              </TouchableOpacity>
            ) : (
              <View style={styles.newCatForm}>
                <Text style={styles.miniLabel}>New Category Name</Text>
                <View style={styles.newCatInputRow}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="enter category name"
                    autoFocus
                    value={newCatName}
                    onChangeText={setNewCatName}
                  />
                  <TouchableOpacity onPress={handleCreateCategory}>
                    <Text style={styles.saveCatText}>Save Category</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </BottomSheetModal>

      {/* Unit Modal */}
      <BottomSheetModal
        visible={unitModalVisible}
        onClose={() => {
          setUnitModalVisible(false);
          setIsAddingCustomUnit(false);
        }}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Unit Type</Text>
            <TouchableOpacity onPress={() => setUnitModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {DEFAULT_UNITS.map((unit) => (
              <TouchableOpacity
                key={unit}
                style={styles.listItem}
                onPress={() => {
                  setForm({ ...form, unit });
                  setIsAddingCustomUnit(false);
                  setUnitModalVisible(false);
                }}
              >
                <Text style={styles.listItemText}>{unit}</Text>
                <View
                  style={[
                    styles.radio,
                    form.unit === unit && styles.radioSelected,
                  ]}
                >
                  {form.unit === unit && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>
            ))}
            {!isAddingCustomUnit ? (
              <TouchableOpacity
                style={styles.addNewBtn}
                onPress={() => setIsAddingCustomUnit(true)}
              >
                <Text style={styles.addNewText}>Add custom unit</Text>
                <Ionicons
                  name="chevron-down"
                  size={16}
                  color={Colors.primary}
                />
              </TouchableOpacity>
            ) : (
              <View style={styles.newCatForm}>
                <Text style={styles.miniLabel}>Custom Unit</Text>
                <View style={styles.newCatInputRow}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="e.g cones, packs"
                    autoFocus
                    value={customUnit}
                    onChangeText={setCustomUnit}
                  />
                  <TouchableOpacity onPress={handleSaveCustomUnit}>
                    <Text style={styles.saveCatText}>Save Unit</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </BottomSheetModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 12,
    flexGrow: 1,
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: Typography.weights.medium,
    color: Colors.text,
  },
  input: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: Colors.text,
  },
  selector: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  selectorText: {
    fontSize: 16,
    color: Colors.text,
  },
  row: {
    flexDirection: "row",
    gap: 16,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: -8,
  },
  infoText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  footer: {
    marginTop: "auto",
    paddingBottom: 40,
    paddingTop: 40,
  },
  modalContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  list: {
    maxHeight: 500,
  },
  listItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  listItemText: {
    fontSize: 16,
    color: Colors.text,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: {
    borderColor: Colors.primary,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
  },
  addNewBtn: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 20,
  },
  addNewText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  newCatForm: {
    marginTop: 10,
    marginBottom: 20,
    gap: 8,
  },
  miniLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  newCatInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  saveCatText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
});
