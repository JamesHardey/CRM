import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { BottomSheetModal } from "../BottomSheetModal";
import { Colors } from "../../theme/colors";
import { Typography } from "../../theme/typography";
import { MaterialItem } from "../../types/inventory.types";
import { PrimaryButton } from "../PrimaryButton";

interface StockAdjustModalProps {
  visible: boolean;
  onClose: () => void;
  type: "IN" | "OUT";
  material: MaterialItem;
  onConfirm: (data: any) => void;
  isSubmitting?: boolean;
}

export const StockAdjustModal: React.FC<StockAdjustModalProps> = ({
  visible,
  onClose,
  type,
  material,
  onConfirm,
  isSubmitting = false,
}) => {
  const stock = Number(material.stock ?? material.quantity ?? 0);
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [vendor, setVendor] = useState("");
  const [date, setDate] = useState(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    if (!visible) {
      setQuantity("");
      setReason("");
      setVendor("");
      setDate(new Date());
      setShowDatePicker(false);
    }
  }, [visible]);

  const formattedDate = useMemo(
    () =>
      date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    [date],
  );

  const handleDateChange = (
    event: DateTimePickerEvent,
    selectedDate?: Date,
  ) => {
    if (Platform.OS !== "ios") {
      setShowDatePicker(false);
    }

    if (event.type === "dismissed" || !selectedDate) {
      return;
    }

    setDate(selectedDate);
  };

  const handleConfirm = () => {
    const parsedQuantity = parseFloat(quantity);

    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      return;
    }

    const data: any = {
      type,
      quantity: parsedQuantity,
      date: date.toISOString(),
    };

    if (type === "IN") {
      if (vendor) data.vendor = vendor;
    } else {
      data.reason = reason;
    }

    onConfirm(data);
  };

  const parsedQuantity = parseFloat(quantity);
  const isOverdrawn =
    type === "OUT" && Number.isFinite(parsedQuantity) && parsedQuantity > stock;
  const isValid = quantity && parsedQuantity > 0 && !isOverdrawn;

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <View style={styles.header}>
          <Text style={styles.title}>{type === "IN" ? "Stock In" : "Stock Out"}</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={Colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} bounces={false}>
          <View style={styles.materialInfo}>
            <Text style={styles.materialLabel}>Material</Text>
            <Text style={styles.materialName}>{material.name}</Text>
            <Text style={styles.currentStock}>Current Stock: {stock} {material.unit}</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                {type === "IN" ? "Quantity Received" : "Quantity"}
              </Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                keyboardType="numeric"
                value={quantity}
                onChangeText={setQuantity}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Date</Text>
              <TouchableOpacity
                style={styles.dateInput}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={styles.dateText}>{formattedDate}</Text>
                <Ionicons
                  name="calendar-outline"
                  size={18}
                  color={Colors.textSecondary}
                />
              </TouchableOpacity>
              {showDatePicker ? (
                <DateTimePicker
                  value={date}
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  onChange={handleDateChange}
                  maximumDate={new Date()}
                />
              ) : null}
            </View>

            {type === "IN" ? (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Vendor (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter vendor"
                  value={vendor}
                  onChangeText={setVendor}
                />
              </View>
            ) : (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Reason</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter Stock Out reason"
                  value={reason}
                  onChangeText={setReason}
                />
              </View>
            )}

            {isOverdrawn ? (
              <Text style={styles.errorText}>
                You only have {stock} {material.unit} available.
              </Text>
            ) : null}
          </View>

          <PrimaryButton
            title={type === "IN" ? "Confirm Stock In" : "Confirm Stock Out"}
            onPress={handleConfirm}
            loading={isSubmitting}
            disabled={!isValid || isSubmitting}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  closeBtn: {
    padding: 4,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  materialInfo: {
    backgroundColor: Colors.secondary,
    padding: 16,
    borderRadius: 16,
    marginBottom: 24,
  },
  materialLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  materialName: {
    fontSize: 16,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 4,
  },
  currentStock: {
    fontSize: 12,
    fontWeight: Typography.weights.medium,
    color: Colors.textSecondary,
  },
  form: {
    gap: 20,
    marginBottom: 32,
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
  dateInput: {
    minHeight: 48,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateText: {
    fontSize: 16,
    color: Colors.text,
  },
  row: {
    flexDirection: "row",
    gap: 16,
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    marginTop: -8,
  },
});
