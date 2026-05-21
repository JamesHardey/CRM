import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import { AppHeader } from "../../src/components/AppHeader";
import { Ionicons } from "@expo/vector-icons";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import {
  useMeasurement,
  useMeasurementFields,
  useUpdateMeasurement,
  useDeleteMeasurement,
} from "../../src/hooks/useMeasurements";
import { useToast } from "../../src/components/Toast";
import {
  getMeasurementFieldsByGender,
  groupMeasurementFields,
} from "../../src/utils/measurement-fields";
import {
  dismissToWithFallback,
  goBackWithFallback,
} from "../../src/utils/flow-navigation";
import {
  inchToCm,
  cmToInch,
  formatMeasurement,
} from "../../src/utils/measurement";
import { SkeletonDetail } from "../../src/components/Skeleton";

export default function MeasurementDetailsScreen() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { showToast } = useToast();
  const [unit, setUnit] = useState<"inch" | "cm">("inch");

  const { data: measurement, isLoading } = useMeasurement(id as string, {
    unit,
  });
  const { data: measurementFieldsData } = useMeasurementFields(
    measurement?.customer?.gender,
  );
  const updateMutation = useUpdateMeasurement();
  const deleteMutation = useDeleteMeasurement();

  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);

  const [editSections, setEditSections] = useState({
    upper: true,
    mid: false,
    lower: false,
  });

  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [customName, setCustomName] = useState("");
  const [customValue, setCustomValue] = useState("");
  const isValidMeasurementValue = (value: string) =>
    /^\d+(\.\d+)?$/.test(value.trim());
  const handleCustomValueChange = (value: string) => {
    if (value && !/^\d*\.?\d*$/.test(value)) {
      showToast({
        message: "Custom measurement must be a number only.",
        type: "error",
      });
      return;
    }

    setCustomValue(value);
  };

  useEffect(() => {
    if (measurement?.measurements) {
      const stringified: Record<string, string> = Object.entries(
        measurement.measurements,
      ).reduce(
        (acc, [key, value]) => ({
          ...acc,
          [key]: value !== null && value !== undefined ? String(value) : "",
        }),
        {},
      );
      setEditValues(stringified);
    }
  }, [measurement]);

  const toggleEditSection = (section: keyof typeof editSections) => {
    setEditSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  if (isLoading || !measurement) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader
          title="Measurement Details"
          onBack={() =>
            dismissToWithFallback(
              router,
              "/body-measurement",
              "/body-measurement",
            )
          }
        />
        <SkeletonDetail sections={3} />
      </SafeAreaView>
    );
  }

  const mData = measurement.measurements || {};
  const baseFields = getMeasurementFieldsByGender(
    measurementFieldsData?.fields,
    measurement.customer?.gender,
  );

  const groupedFields = groupMeasurementFields(baseFields, mData);

  const modalGroupedFields = groupMeasurementFields(baseFields, editValues);

  const sections = [
    {
      title: "Upper Body",
      fields: groupedFields.upper
        .map((field) => ({ label: field.label, value: mData[field.key] }))
        .filter((f) => f.value),
    },
    {
      title: "Mid Body",
      fields: groupedFields.mid
        .map((field) => ({ label: field.label, value: mData[field.key] }))
        .filter((f) => f.value),
    },
    {
      title: "Lower Body",
      fields: groupedFields.lower
        .map((field) => ({ label: field.label, value: mData[field.key] }))
        .filter((f) => f.value),
    },
    {
      title: "Custom Measurement",
      fields: groupedFields.custom
        .map((field) => ({
          label: field.label,
          key: field.key,
          value: mData[field.key],
        }))
        .filter((f) => f.value),
    },
  ].filter((s) => s.fields.length > 0);

  const handleSave = async () => {
    try {
      const normalizedValues = Object.entries(editValues).reduce<
        Record<string, string>
      >((acc, [key, value]) => {
        const trimmedValue = value.trim();

        if (!trimmedValue) {
          return acc;
        }

        if (!isValidMeasurementValue(trimmedValue)) {
          throw new Error(`${key} must be a valid number.`);
        }

        acc[key] = trimmedValue;
        return acc;
      }, {});

      await updateMutation.mutateAsync({
        id: id as string,
        data: {
          measurements: normalizedValues,
          unit: unit,
        },
      });
      setEditModalVisible(false);
      showToast({
        message: "Measurement updated successfully",
        type: "success",
      });
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Failed to save measurement.";
      showToast({
        message,
        type: "error",
      });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(id as string);
      setDeleteModalVisible(false);
      goBackWithFallback(router, "/body-measurement");
    } catch (e) {
      console.error(e);
    }
  };

  const handleEditChange = (key: string, value: string) => {
    if (value && !/^\d*\.?\d*$/.test(value)) {
      showToast({
        message: `${key} must be a number only.`,
        type: "error",
      });
      return;
    }

    setEditValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleUnitChange = (newUnit: "inch" | "cm") => {
    if (newUnit === unit) return;

    // If edit modal is open, we should convert the values in the edit state as well
    if (isEditModalVisible) {
      const converted = Object.entries(editValues).reduce<
        Record<string, string>
      >((acc, [key, value]) => {
        if (value && !isNaN(parseFloat(value))) {
          acc[key] = String(
            newUnit === "cm" ? inchToCm(value) : cmToInch(value),
          );
        } else {
          acc[key] = value;
        }
        return acc;
      }, {});
      setEditValues(converted);

      if (customValue && !isNaN(parseFloat(customValue))) {
        setCustomValue(
          String(
            newUnit === "cm" ? inchToCm(customValue) : cmToInch(customValue),
          ),
        );
      }
    }

    setUnit(newUnit);
  };

  const handleRemoveCustom = (key: string) =>
    setEditValues((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  const handleAddCustom = () => {
    if (customName.trim() && customValue.trim()) {
      if (!isValidMeasurementValue(customValue)) {
        showToast({
          message: `${customName.trim()} must be a valid number.`,
          type: "error",
        });
        return;
      }

      handleEditChange(customName.trim(), customValue.trim());
      setCustomName("");
      setCustomValue("");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Measurement Details"
        onBack={() =>
          dismissToWithFallback(
            router,
            "/body-measurement",
            "/body-measurement",
          )
        }
        rightComponent={
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.headerAction}
              onPress={() => setEditModalVisible(true)}
            >
              <Ionicons
                name="create-outline"
                size={18}
                color={Colors.primary}
              />
              <Text style={styles.actionText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerAction}
              onPress={() => setDeleteModalVisible(true)}
            >
              <Ionicons name="trash-outline" size={18} color={Colors.error} />
              <Text style={[styles.actionText, { color: Colors.error }]}>
                Delete
              </Text>
            </TouchableOpacity>
          </View>
        }
      />

      <View style={styles.unitToggleContainer}>
        <View style={styles.unitToggle}>
          <TouchableOpacity
            style={[styles.unitBtn, unit === "inch" && styles.unitBtnActive]}
            onPress={() => handleUnitChange("inch")}
          >
            <Text
              style={[
                styles.unitText,
                unit === "inch" && styles.unitTextActive,
              ]}
            >
              Inches (in)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.unitBtn, unit === "cm" && styles.unitBtnActive]}
            onPress={() => handleUnitChange("cm")}
          >
            <Text
              style={[styles.unitText, unit === "cm" && styles.unitTextActive]}
            >
              Centimeters (cm)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Customer Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={24} color={Colors.primary} />
          </View>
          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.customerName}>
                {measurement.customer?.name || "Unknown"}
              </Text>
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>
                  {measurement.customer?.status || "Active"}
                </Text>
              </View>
            </View>
            <View style={styles.metaRow}>
              <Ionicons
                name="person-outline"
                size={14}
                color={Colors.textSecondary}
              />
              <Text style={styles.metaText}>
                {measurement.customer?.gender || "N/A"}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons
                name="call-outline"
                size={14}
                color={Colors.textSecondary}
              />
              <Text style={styles.metaText}>
                {measurement.customer?.phone || "N/A"}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons
                name="mail-outline"
                size={14}
                color={Colors.textSecondary}
              />
              <Text style={styles.metaText}>
                {measurement.customer?.email || "N/A"}
              </Text>
            </View>
          </View>
        </View>

        {/* Measurement Sections */}
        <Text style={styles.bodyTitle}>Body Measurements</Text>

        {sections.map((section, sIndex) => (
          <View key={sIndex} style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.grid}>
              {section.fields.map((field, fIndex) => (
                <View
                  key={fIndex}
                  style={[styles.gridItem, { width: (width - 48 - 12) / 2 }]}
                >
                  <Text style={styles.fieldLabel}>{field.label}</Text>
                  <View
                    style={{ flexDirection: "row", alignItems: "baseline" }}
                  >
                    <Text style={styles.fieldValue}>{field.value}</Text>
                    <Text style={styles.fieldUnitSmall}>
                      {" "}
                      {unit === "inch" ? "in" : "cm"}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ))}

        <View style={styles.footerInfo}>
          <Ionicons
            name="time-outline"
            size={16}
            color={Colors.textSecondary}
          />
          <Text style={styles.footerText}>
            Last Updated{" "}
            {measurement.updatedAt
              ? new Date(measurement.updatedAt).toLocaleDateString()
              : "N/A"}
          </Text>
        </View>
      </ScrollView>

      {/* Edit Measurement Modal */}
      <Modal
        visible={isEditModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.editModalContent}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Measurement</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <EditMeasurementSection
                title="Upper Body"
                isOpen={editSections.upper}
                onToggle={() => toggleEditSection("upper")}
                fields={modalGroupedFields.upper.map((field) => ({
                  label: field.label,
                  key: field.key,
                  value: editValues[field.key] || "",
                }))}
                unit={unit}
                onChange={handleEditChange}
              />

              <EditMeasurementSection
                title="Mid Body"
                isOpen={editSections.mid}
                onToggle={() => toggleEditSection("mid")}
                fields={modalGroupedFields.mid.map((field) => ({
                  label: field.label,
                  key: field.key,
                  value: editValues[field.key] || "",
                }))}
                unit={unit}
                onChange={handleEditChange}
              />

              <EditMeasurementSection
                title="Lower Body"
                isOpen={editSections.lower}
                onToggle={() => toggleEditSection("lower")}
                fields={modalGroupedFields.lower.map((field) => ({
                  label: field.label,
                  key: field.key,
                  value: editValues[field.key] || "",
                }))}
                unit={unit}
                onChange={handleEditChange}
              />

              <View style={styles.customEditSection}>
                <Text style={styles.sectionTitleText}>Custom Measurement</Text>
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
                    <TouchableOpacity
                      style={styles.addCustomBtn}
                      onPress={handleAddCustom}
                    >
                      <Ionicons name="add" size={20} color={Colors.primary} />
                      <Text style={styles.addCustomText}>Add</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.customItemList}>
                  {modalGroupedFields.custom
                    .filter(
                      (field, index, allFields) =>
                        allFields.findIndex(
                          (item) => item.key === field.key,
                        ) === index,
                    )
                    .map((field) => (
                      <View key={field.key} style={styles.customItem}>
                        <View>
                          <Text style={styles.customItemName}>
                            {field.label}
                          </Text>
                          <TextInput
                            style={[styles.customValueInput, { minWidth: 100 }]}
                            placeholder="0.00"
                            keyboardType="numeric"
                            value={editValues[field.key] || ""}
                            onChangeText={(val) =>
                              handleEditChange(field.key, val)
                            }
                          />
                          <Text style={styles.inputUnitSmall}>
                            {unit === "inch" ? "in" : "cm"}
                          </Text>
                        </View>
                        {editValues[field.key] ? (
                          <TouchableOpacity
                            style={styles.removeItemBtn}
                            onPress={() => handleRemoveCustom(field.key)}
                          >
                            <Ionicons
                              name="close"
                              size={16}
                              color={Colors.error}
                            />
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    ))}
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <PrimaryButton
                title={
                  updateMutation.isPending ? "Saving..." : "Save Measurement"
                }
                onPress={handleSave}
                disabled={updateMutation.isPending}
                style={styles.saveBtn}
              />
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={isDeleteModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlayCenter}
          onPress={() => setDeleteModalVisible(false)}
        >
          <Pressable
            style={styles.deleteModalContent}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.deleteIconContainer}>
              <Ionicons name="trash-outline" size={32} color={Colors.error} />
            </View>
            <Text style={styles.deleteTitle}>
              Are you sure you want to delete this measurement?
            </Text>

            <View style={styles.deleteActionRow}>
              <TouchableOpacity
                style={styles.deleteCancelBtn}
                onPress={() => setDeleteModalVisible(false)}
              >
                <Text style={styles.deleteCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteConfirmBtn}
                onPress={handleDelete}
                disabled={deleteMutation.isPending}
              >
                <Text style={styles.deleteConfirmText}>
                  {deleteMutation.isPending ? "Deleting..." : "Delete"}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function EditMeasurementSection({
  title,
  isOpen,
  onToggle,
  fields,
  unit,
  onChange,
}: {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  fields: Array<{ label: string; key: string; value: string }>;
  unit: "inch" | "cm";
  onChange: (key: string, val: string) => void;
}) {
  return (
    <View style={styles.editSectionCard}>
      <TouchableOpacity style={styles.sectionHeader} onPress={onToggle}>
        <View>
          <Text style={styles.sectionTitleText}>{title}</Text>
          <Text style={styles.sectionSubtitleText}>
            {fields.length} of {fields.length} completed
          </Text>
        </View>
        <Ionicons
          name={isOpen ? "chevron-up" : "chevron-down"}
          size={20}
          color={Colors.textSecondary}
        />
      </TouchableOpacity>

      {isOpen && (
        <View style={styles.sectionContent}>
          {fields.map((field) => (
            <View key={field.key} style={styles.formGroup}>
              <Text style={styles.formLabel}>{field.label}</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.formInput}
                  value={field.value}
                  onChangeText={(val) => onChange(field.key, val)}
                  keyboardType="numeric"
                />
                <Text style={styles.inputUnit}>
                  {unit === "inch" ? "in" : "cm"}
                </Text>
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
  unitToggleContainer: {
    paddingHorizontal: 24,
    marginTop: 8,
  },
  unitToggle: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    borderRadius: 20,
    padding: 4,
  },
  unitBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 16,
  },
  unitBtnActive: {
    backgroundColor: Colors.white,
    elevation: 2,
    shadowColor: "#000",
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
  headerRight: {
    flexDirection: "row",
    gap: 12,
    marginRight: 8,
  },
  headerAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  actionText: {
    fontSize: 12,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  content: {
    padding: 24,
  },
  profileCard: {
    flexDirection: "row",
    gap: 16,
    padding: 16,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 24,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  customerName: {
    fontSize: 16,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  activeBadge: {
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
    color: Colors.success,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  metaText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  bodyTitle: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 16,
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  gridItem: {
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FFFFFF",
  },
  fieldLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  fieldValue: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  fieldUnitSmall: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  footerInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F0FAFF",
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  footerText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  editModalContent: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  modalScroll: {
    padding: 24,
  },
  editSectionCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    marginBottom: 16,
    overflow: "hidden",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: Colors.white,
  },
  sectionTitleText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  sectionSubtitleText: {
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
    flexDirection: "row",
    alignItems: "center",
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
  inputUnitSmall: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginRight: 4,
  },
  customEditSection: {
    marginTop: 8,
    gap: 12,
    marginBottom: 24,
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
    flexDirection: "row",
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
    flexDirection: "row",
    alignItems: "center",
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
  customItemList: {
    gap: 12,
    marginTop: 8,
  },
  customItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FFFFFF",
  },
  customItemName: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  customItemValue: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  removeItemBtn: {
    width: 24,
    height: 24,
    backgroundColor: "#FEE2E2",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  modalFooter: {
    flexDirection: "row",
    padding: 24,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  cancelBtn: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#F0F9FF",
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  saveBtn: {
    flex: 2,
  },
  // Delete Modal
  deleteModalContent: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    width: "100%",
  },
  deleteIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  deleteTitle: {
    fontSize: 16,
    fontWeight: Typography.weights.medium,
    color: Colors.text,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  deleteActionRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  deleteCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F0F9FF",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteCancelText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  deleteConfirmBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#B91C1C",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteConfirmText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
});
