import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "../../../src/components/AppHeader";
import { BottomSheetModal } from "../../../src/components/BottomSheetModal";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { useToast } from "../../../src/components/Toast";
import {
  useCreateCategory,
  useMaterial,
  useMaterialCategories,
  useUpdateMaterial,
} from "../../../src/hooks/useMaterialInventory";
import { AccessRestrictedState } from "../../../src/components/AccessRestrictedState";
import { useFeatureAccess } from "../../../src/hooks/useFeatureAccess";
import { dismissToWithFallback } from "../../../src/utils/flow-navigation";
import { Colors } from "../../../src/theme/colors";
import { Typography } from "../../../src/theme/typography";

const DEFAULT_UNITS = ["Meters", "Yards", "Pieces", "Units"];

export default function EditMaterialScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const {
    user,
    permissionsLoading,
    isBusinessOwner,
    canEditInventory,
  } = useFeatureAccess();
  const materialId = String(id || "");
  const { data: material, isLoading } = useMaterial(materialId, canEditInventory);
  const { data: categories, isLoading: isLoadingCategories } =
    useMaterialCategories(canEditInventory);
  const { mutate: updateMaterial, isPending: isUpdating } = useUpdateMaterial();
  const { mutate: createCategory } = useCreateCategory();

  const [form, setForm] = useState({
    name: "",
    categoryId: "",
    categoryName: "Select category",
    fabricType: "",
    unit: "Units",
    reorderLevel: "0",
  });
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [unitModalVisible, setUnitModalVisible] = useState(false);
  const [isAddingNewCategory, setIsAddingNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isAddingCustomUnit, setIsAddingCustomUnit] = useState(false);
  const [customUnit, setCustomUnit] = useState("");

  if (user && permissionsLoading && !isBusinessOwner) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Edit Material" onBack={() => dismissToWithFallback(router, `/inventory/${materialId}`, "/inventory")} />
        <View style={styles.center}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (user && !canEditInventory) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Edit Material" onBack={() => dismissToWithFallback(router, `/inventory/${materialId}`, "/inventory")} />
        <AccessRestrictedState
          title="Inventory updates"
          message="Updating materials and stock records is available when your role includes inventory edit access."
          icon="create-outline"
          actionLabel="Back to Inventory"
          onActionPress={() => dismissToWithFallback(router, `/inventory/${materialId}`, "/inventory")}
        />
      </SafeAreaView>
    );
  }

  useEffect(() => {
    if (!material) return;

    setForm({
      name: material.name || "",
      categoryId: material.categoryId || "",
      categoryName: material.categoryName || material.category || "Select category",
      fabricType: material.fabricType || "",
      unit: material.unit || "Units",
      reorderLevel: String(material.reorderLevel ?? 0),
    });
  }, [material]);

  const handleSave = () => {
    const reorderLevel = parseFloat(form.reorderLevel);

    if (!form.name.trim()) {
      showToast({ message: "Material name is required.", type: "error" });
      return;
    }

    if (!form.categoryId) {
      showToast({ message: "Select a material category.", type: "error" });
      return;
    }

    if (!form.unit.trim()) {
      showToast({ message: "Unit of measurement is required.", type: "error" });
      return;
    }

    if (!Number.isFinite(reorderLevel) || reorderLevel < 0) {
      showToast({ message: "Enter a valid reorder level.", type: "error" });
      return;
    }

    updateMaterial(
      {
        id: materialId,
        data: {
          name: form.name,
          categoryId: form.categoryId,
          fabricType: form.fabricType || null,
          unit: form.unit,
          reorderLevel,
        },
      },
      {
        onSuccess: () => {
          showToast({ message: "Material updated.", type: "success" });
          router.back();
        },
      },
    );
  };

  const handleCreateCategory = () => {
    const name = newCategoryName.trim();
    if (!name) return;

    createCategory(name, {
      onSuccess: (category: any) => {
        setForm({
          ...form,
          categoryId: category.id,
          categoryName: category.name,
        });
        setNewCategoryName("");
        setIsAddingNewCategory(false);
        setCategoryModalVisible(false);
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

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Edit Material" />
        <View style={styles.center}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!material) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Edit Material" />
        <View style={styles.center}>
          <Text style={styles.emptyText}>Material not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Edit Material" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.content} bounces={false}>
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Material Category</Text>
              <TouchableOpacity
                style={styles.selector}
                onPress={() => setCategoryModalVisible(true)}
              >
                <Text style={styles.selectorText}>{form.categoryName}</Text>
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
                onChangeText={(name) => setForm({ ...form, name })}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Fabric Type</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g Silk, Cotton"
                value={form.fabricType}
                onChangeText={(fabricType) => setForm({ ...form, fabricType })}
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

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Reorder Level</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                keyboardType="numeric"
                value={form.reorderLevel}
                onChangeText={(reorderLevel) =>
                  setForm({ ...form, reorderLevel })
                }
              />
              <Text style={styles.helperText}>
                Stock quantity is changed from Stock In/Stock Out so movement
                history stays accurate.
              </Text>
            </View>
          </View>

          <View style={styles.footer}>
            <PrimaryButton
              title="Save Changes"
              onPress={handleSave}
              loading={isUpdating}
              disabled={isUpdating}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomSheetModal
        visible={categoryModalVisible}
        onClose={() => {
          setCategoryModalVisible(false);
          setIsAddingNewCategory(false);
        }}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Material Category</Text>
            <TouchableOpacity onPress={() => setCategoryModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {isLoadingCategories ? (
              <ActivityIndicator color={Colors.primary} />
            ) : (
              categories?.map((category: any) => (
                <TouchableOpacity
                  key={category.id}
                  style={styles.listItem}
                  onPress={() => {
                    setForm({
                      ...form,
                      categoryId: category.id,
                      categoryName: category.name,
                    });
                    setCategoryModalVisible(false);
                  }}
                >
                  <Text style={styles.listItemText}>{category.name}</Text>
                  <View
                    style={[
                      styles.radio,
                      form.categoryId === category.id && styles.radioSelected,
                    ]}
                  >
                    {form.categoryId === category.id ? (
                      <View style={styles.radioInner} />
                    ) : null}
                  </View>
                </TouchableOpacity>
              ))
            )}

            {!isAddingNewCategory ? (
              <TouchableOpacity
                style={styles.addNewBtn}
                onPress={() => setIsAddingNewCategory(true)}
              >
                <Text style={styles.addNewText}>Add new category</Text>
                <Ionicons
                  name="chevron-down"
                  size={16}
                  color={Colors.primary}
                />
              </TouchableOpacity>
            ) : (
              <View style={styles.inlineForm}>
                <Text style={styles.miniLabel}>New Category Name</Text>
                <View style={styles.inlineInputRow}>
                  <TextInput
                    style={[styles.input, styles.inlineInput]}
                    placeholder="enter category name"
                    autoFocus
                    value={newCategoryName}
                    onChangeText={setNewCategoryName}
                  />
                  <TouchableOpacity onPress={handleCreateCategory}>
                    <Text style={styles.saveInlineText}>Save Category</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </BottomSheetModal>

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
                  {form.unit === unit ? <View style={styles.radioInner} /> : null}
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
              <View style={styles.inlineForm}>
                <Text style={styles.miniLabel}>Custom Unit</Text>
                <View style={styles.inlineInputRow}>
                  <TextInput
                    style={[styles.input, styles.inlineInput]}
                    placeholder="e.g cones, packs"
                    autoFocus
                    value={customUnit}
                    onChangeText={setCustomUnit}
                  />
                  <TouchableOpacity onPress={handleSaveCustomUnit}>
                    <Text style={styles.saveInlineText}>Save Unit</Text>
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
  keyboardView: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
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
  helperText: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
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
  inlineForm: {
    gap: 8,
    marginBottom: 20,
    marginTop: 10,
  },
  miniLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  inlineInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  inlineInput: {
    flex: 1,
  },
  saveInlineText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: Typography.weights.bold,
  },
});
