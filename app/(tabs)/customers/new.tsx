import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Colors } from "../../../src/theme/colors";
import { Typography } from "../../../src/theme/typography";
import { AppHeader } from "../../../src/components/AppHeader";
import { BottomSheetModal } from "../../../src/components/BottomSheetModal";
import { PhoneInput } from "../../../src/components/PhoneInput";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { Ionicons } from "@expo/vector-icons";
import { useCreateCustomer } from "../../../src/hooks/useCustomers";
import { useViewerLocation } from "../../../src/hooks/useViewerLocation";
import { useToast } from "../../../src/components/Toast";
import { DEFAULT_COUNTRY, Country } from "../../../src/constants/countries";
import { normalizeCustomer } from "../../../src/utils/domain-normalizers";
import axios from "axios";
import {
  getStringParam,
  replaceWithFallback,
} from "../../../src/utils/flow-navigation";
import { useOrderStore } from "../../../src/stores/order.store";

export default function AddCustomerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState("Male");
  const [status, setStatus] = useState("New");
  const [address, setAddress] = useState("");
  const [selectedCountry, setSelectedCountry] =
    useState<Country>(DEFAULT_COUNTRY);
  const [isStatusModalVisible, setStatusModalVisible] = useState(false);
  const {
    setCustomer: setOrderCustomer,
    setMeasurementType,
    setSelectedMeasurement,
  } = useOrderStore();
  const flow = getStringParam(params.flow);
  const returnTo = getStringParam(params.returnTo);
  const nextStep = getStringParam(params.nextStep);

  const createMutation = useCreateCustomer();
  const { detectedCountry } = useViewerLocation();

  useEffect(() => {
    if (!detectedCountry) {
      return;
    }

    setSelectedCountry((currentCountry) =>
      currentCountry.name === DEFAULT_COUNTRY.name
        ? detectedCountry
        : currentCountry,
    );
  }, [detectedCountry]);

  const getNormalizedPhone = () => {
    const digitsOnly = phone.replace(/\D/g, "").replace(/^0+/, "");

    if (!digitsOnly) {
      return "";
    }

    return `${selectedCountry.code}${digitsOnly}`;
  };

  const validateForm = () => {
    if (!name.trim()) {
      return "Customer name is required.";
    }

    if (!phone.trim()) {
      return "Phone number is required.";
    }

    if (phone.replace(/\D/g, "").replace(/^0+/, "").length < 10) {
      return "Enter a valid phone number.";
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "Enter a valid email address.";
    }

    return null;
  };

  const handleSave = async () => {
    const validationError = validateForm();

    if (validationError) {
      showToast({
        message: validationError,
        type: "error",
      });
      return;
    }

    try {
      const response = await createMutation.mutateAsync({
        name: name.trim(),
        phone: getNormalizedPhone(),
        email: email.trim().toLowerCase() || undefined,
        gender,
        status: status.toLowerCase(),
        address: address.trim() || undefined,
      });
      const createdCustomer = normalizeCustomer(
        response?.data?.customer ||
          response?.customer ||
          response?.data ||
          response,
      );

      showToast({
        message: "Customer added successfully.",
        type: "success",
      });

      if (flow === "order" && createdCustomer) {
        setOrderCustomer(createdCustomer);
        setMeasurementType("new");
        setSelectedMeasurement({ id: null, measurements: {} });
        replaceWithFallback(
          router,
          nextStep,
          "/orders/new-order/products-pricing",
        );
        return;
      }

      if (createdCustomer?.id) {
        router.replace(`/customers/${createdCustomer.id}`);
        return;
      }

      replaceWithFallback(router, returnTo, "/customers");
    } catch (e) {
      const message =
        axios.isAxiosError(e) && e.response?.data?.message
          ? e.response.data.message
          : "Failed to add customer.";

      showToast({
        message,
        type: "error",
      });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Add Customer"
        onBack={() => replaceWithFallback(router, returnTo, "/customers")}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Customer name*</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter customer name"
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={styles.inputGroup}>
          <PhoneInput
            label="Phone number*"
            phoneNumber={phone}
            onPhoneNumberChange={setPhone}
            selectedCountry={selectedCountry}
            onCountryChange={setSelectedCountry}
            helperText="Use the customer's active contact number."
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter email"
            value={email}
            onChangeText={(value) => setEmail(value.toLowerCase())}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Gender*</Text>
          <View style={styles.genderRow}>
            {["Male", "Female"].map((g) => (
              <TouchableOpacity
                key={g}
                style={[
                  styles.genderBtn,
                  gender === g && styles.genderBtnActive,
                ]}
                onPress={() => setGender(g)}
              >
                <Text
                  style={[
                    styles.genderText,
                    gender === g && styles.genderTextActive,
                  ]}
                >
                  {g}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Status*</Text>
          <TouchableOpacity
            style={styles.selectBtn}
            onPress={() => setStatusModalVisible(true)}
          >
            <Text style={styles.selectText}>{status}</Text>
            <Ionicons
              name="chevron-down"
              size={20}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Address</Text>
          <TextInput
            style={[styles.input, { height: 100, paddingTop: 12 }]}
            placeholder="Enter address"
            value={address}
            onChangeText={setAddress}
            multiline
          />
        </View>

        <View style={styles.footer}>
          <PrimaryButton
            title={createMutation.isPending ? "Adding..." : "Add Customer"}
            onPress={handleSave}
            disabled={createMutation.isPending}
          />
        </View>
      </ScrollView>

      <StatusModal
        visible={isStatusModalVisible}
        onClose={() => setStatusModalVisible(false)}
        selected={status}
        onSelect={(val) => {
          setStatus(val);
          setStatusModalVisible(false);
        }}
      />
    </SafeAreaView>
  );
}

function StatusModal({ visible, onClose, selected, onSelect }: any) {
  const statuses = ["New", "Active", "VIP"];
  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <View style={styles.modalContent}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Select Status</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={Colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.modalBody}>
          {statuses.map((s) => (
            <TouchableOpacity
              key={s}
              style={[
                styles.statusOption,
                selected === s && styles.statusOptionActive,
              ]}
              onPress={() => onSelect(s)}
            >
              <View
                style={[styles.radio, selected === s && styles.radioActive]}
              >
                {selected === s && <View style={styles.radioInner} />}
              </View>
              <Text style={styles.statusOptionText}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.modalFooter}>
          <PrimaryButton title="Select" onPress={onClose} />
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
    paddingBottom: 140,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: "#1C1917",
    fontWeight: "500",
    marginBottom: 8,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 14,
    color: Colors.text,
  },
  genderRow: {
    flexDirection: "row",
    gap: 12,
  },
  genderBtn: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.white,
  },
  genderBtnActive: {
    borderColor: Colors.gold,
    backgroundColor: "#FEFCE8",
  },
  genderText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  genderTextActive: {
    color: Colors.gold,
    fontWeight: Typography.weights.bold,
  },
  selectBtn: {
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.white,
  },
  selectText: {
    fontSize: 14,
    color: Colors.text,
  },
  footer: {
    marginTop: 32,
    marginBottom: 24,
  },
  modalContent: {
    backgroundColor: Colors.white,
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
  modalBody: {
    padding: 24,
  },
  statusOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF",
  },
  statusOptionActive: {
    backgroundColor: "#FFFBEB",
  },
  statusOptionText: {
    fontSize: 16,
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
  modalFooter: {
    padding: 24,
    paddingBottom: 40,
  },
});
