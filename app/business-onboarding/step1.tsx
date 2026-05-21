import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Image,
  FlatList,
  TextStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useToast } from "../../src/components/Toast";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import { PhoneInput } from "../../src/components/PhoneInput";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { Ionicons } from "@expo/vector-icons";
import {
  COUNTRIES,
  Country,
  DEFAULT_COUNTRY,
} from "../../src/constants/countries";
import { useAuthStore } from "../../src/stores/auth.store";
import { getEmojiImageUri } from "../../src/utils/emoji";
import { useOnboardingStore } from "../../src/stores/onboarding.store";
import { BottomSheetModal } from "../../src/components/BottomSheetModal";
import { goBackWithFallback } from "../../src/utils/flow-navigation";
import { useViewerLocation } from "../../src/hooks/useViewerLocation";
import { SearchField } from "../../src/components/SearchField";

type WebStyle = TextStyle & { outlineStyle?: string };

export default function BusinessOnboardingStep1() {
  const router = useRouter();
  const { showToast } = useToast();
  const { user, setHasStartedOnboarding } = useAuthStore();
  const { draft, isHydrated, initialize, setDraft, applyLocationDefaults } =
    useOnboardingStore();
  const { data: viewerLocation } = useViewerLocation();

  const [isCountryModalVisible, setIsCountryModalVisible] = useState(false);
  const [isCurrencyModalVisible, setIsCurrencyModalVisible] = useState(false);
  const [countrySearchValue, setCountrySearchValue] = useState("");
  const [focusedField, setFocusedField] = useState<string | null>(null);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (!isHydrated || !viewerLocation?.location) {
      return;
    }

    void applyLocationDefaults(viewerLocation.location);
  }, [applyLocationDefaults, isHydrated, viewerLocation]);

  const selectedCountry = useMemo<Country>(
    () =>
      COUNTRIES.find(
        (country) =>
          country.name === draft.country && country.code === draft.countryCode,
      ) ||
      COUNTRIES.find((country) => country.name === draft.country) ||
      DEFAULT_COUNTRY,
    [draft.country, draft.countryCode],
  );

  const selectedCountryFlagUri = getEmojiImageUri(selectedCountry.flag);
  const filteredCountries = COUNTRIES.filter((country) => {
    const query = countrySearchValue.trim().toLowerCase();

    if (!query) {
      return true;
    }

    return (
      country.name.toLowerCase().includes(query) ||
      country.code.toLowerCase().includes(query)
    );
  });
  const orderedCountries = useMemo(
    () => [
      selectedCountry,
      ...filteredCountries.filter(
        (country) => country.name !== selectedCountry.name,
      ),
    ],
    [filteredCountries, selectedCountry],
  );

  const handleBack = async () => {
    await setHasStartedOnboarding(false);
    goBackWithFallback(router, "/welcome");
  };

  const handleContinue = async () => {
    if (!draft.businessName.trim() || !selectedCountry) {
      showToast({
        message: "Business name and country are required.",
        type: "error",
      });
      return;
    }

    if (!draft.phoneNumber.trim()) {
      showToast({
        message: "Contact number is required.",
        type: "error",
      });
      return;
    }

    await setDraft({
      businessName: draft.businessName.trim(),
      address: draft.address.trim(),
      phoneNumber: draft.phoneNumber.trim(),
      referralCode: draft.referralCode.trim(),
      country: selectedCountry.name,
      countryCode: selectedCountry.code,
      countryFlag: selectedCountry.flag,
    });

    router.push("/business-onboarding/step2");
  };

  const currencies = [
    { label: "₦ (NGN)", value: "NGN" },
    { label: "$ (USD)", value: "USD" },
    { label: "£ (GBP)", value: "GBP" },
  ];

  if (!isHydrated) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => void handleBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#1C1917" />
        </TouchableOpacity>
        <Text style={styles.progressText}>Step 1 of 2</Text>
      </View>

      <View style={styles.progressContainer}>
        <View style={[styles.progressLine, styles.progressActive]} />
        <View style={[styles.progressLine, styles.progressInactive]} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>Tell us about your fashion business</Text>
          <Text style={styles.subtitle}>
            This helps us personalize your shop.
          </Text>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Business name</Text>
              <TextInput
                style={[
                  styles.input,
                  focusedField === "businessName" && { borderColor: "#0D96D4" },
                ]}
                placeholder="Enter business name"
                placeholderTextColor="#9CA3AF"
                value={draft.businessName}
                onChangeText={(value) => void setDraft({ businessName: value })}
                onFocus={() => setFocusedField("businessName")}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Country</Text>
              <TouchableOpacity
                style={[
                  styles.select,
                  focusedField === "country" && { borderColor: "#0D96D4" },
                ]}
                onPress={() => setIsCountryModalVisible(true)}
                activeOpacity={0.7}
              >
                <View style={styles.selectValue}>
                  {selectedCountryFlagUri ? (
                    <Image
                      source={{ uri: selectedCountryFlagUri }}
                      style={styles.selectFlagImage}
                    />
                  ) : (
                    <Text style={styles.selectFlag}>
                      {selectedCountry.flag}
                    </Text>
                  )}
                  <Text style={styles.selectText}>{selectedCountry.name}</Text>
                </View>
                <Ionicons name="chevron-down" size={20} color="#78716C" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Address</Text>
              <TextInput
                style={[
                  styles.input,
                  focusedField === "address" && { borderColor: "#0D96D4" },
                ]}
                placeholder="Enter address"
                placeholderTextColor="#9CA3AF"
                value={draft.address}
                onChangeText={(value) => void setDraft({ address: value })}
                onFocus={() => setFocusedField("address")}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            {user?.socialUser && (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Referral code (Optional)</Text>
                <TextInput
                  style={[
                    styles.input,
                    focusedField === "referralCode" && {
                      borderColor: "#0D96D4",
                    },
                  ]}
                  placeholder="Enter referral code"
                  placeholderTextColor="#9CA3AF"
                  autoCapitalize="characters"
                  value={draft.referralCode}
                  onChangeText={(value) =>
                    void setDraft({ referralCode: value })
                  }
                  onFocus={() => setFocusedField("referralCode")}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
            )}

            <PhoneInput
              label="Contact number"
              phoneNumber={draft.phoneNumber}
              onPhoneNumberChange={(value) =>
                void setDraft({ phoneNumber: value })
              }
              selectedCountry={selectedCountry}
              onCountryChange={(country) =>
                void setDraft({
                  country: country.name,
                  countryCode: country.code,
                  countryFlag: country.flag,
                })
              }
              helperText="Customers can contact you using this number."
            />

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Main currency</Text>
              <TouchableOpacity
                style={styles.select}
                onPress={() => setIsCurrencyModalVisible(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.selectText}>
                  {currencies.find((c) => c.value === draft.currency)?.label}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#78716C" />
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomSheetModal
        visible={isCountryModalVisible}
        onClose={() => setIsCountryModalVisible(false)}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select country</Text>
            <TouchableOpacity onPress={() => setIsCountryModalVisible(false)}>
              <Ionicons name="close" size={24} color="#1C1917" />
            </TouchableOpacity>
          </View>
          <SearchField
            containerStyle={styles.searchWrapper}
            inputStyle={styles.searchInput}
            iconSize={18}
            placeholder="Search country or code"
            placeholderTextColor="#9CA3AF"
            value={countrySearchValue}
            onChangeText={setCountrySearchValue}
          />
          <FlatList
            data={orderedCountries}
            keyExtractor={(item) => item.name}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.modalListContent}
            renderItem={({ item }) => {
              const flagUri = getEmojiImageUri(item.flag);
              const isSelected = item.name === selectedCountry.name;

              return (
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    isSelected && styles.modalItemSelected,
                  ]}
                  onPress={() => {
                    void setDraft({
                      country: item.name,
                      countryCode: item.code,
                      countryFlag: item.flag,
                    });
                    setCountrySearchValue("");
                    setIsCountryModalVisible(false);
                  }}
                >
                  <View style={styles.modalItemRow}>
                    {flagUri ? (
                      <Image
                        source={{ uri: flagUri }}
                        style={styles.modalFlagImage}
                      />
                    ) : (
                      <Text style={styles.modalItemFlag}>{item.flag}</Text>
                    )}
                    <View style={styles.modalTextGroup}>
                      <Text style={styles.modalItemText}>{item.name}</Text>
                      <Text style={styles.modalItemCode}>{item.code}</Text>
                    </View>
                    {isSelected ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color="#0D96D4"
                      />
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </BottomSheetModal>

      <BottomSheetModal
        visible={isCurrencyModalVisible}
        onClose={() => setIsCurrencyModalVisible(false)}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select main currency</Text>
            <TouchableOpacity onPress={() => setIsCurrencyModalVisible(false)}>
              <Ionicons name="close" size={24} color="#1C1917" />
            </TouchableOpacity>
          </View>
          <View style={styles.modalListContent}>
            {currencies.map((curr) => {
              const isSelected = curr.value === draft.currency;

              return (
                <TouchableOpacity
                  key={curr.value}
                  style={[
                    styles.modalItem,
                    isSelected && styles.modalItemSelected,
                  ]}
                  onPress={() => {
                    void setDraft({ currency: curr.value });
                    setIsCurrencyModalVisible(false);
                  }}
                >
                  <View style={styles.modalItemRow}>
                    <Text style={styles.currencyModalItemText}>
                      {curr.label}
                    </Text>
                    {isSelected ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color="#0D96D4"
                      />
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </BottomSheetModal>

      <View style={styles.footer}>
        <PrimaryButton title="Continue" onPress={handleContinue} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  backButton: {
    padding: 4,
    marginLeft: -4,
  },
  progressContainer: {
    flexDirection: "row",
    paddingHorizontal: 24,
    gap: 8,
    marginTop: 12,
    marginBottom: 32,
  },
  progressLine: {
    flex: 1,
    height: 6,
    borderRadius: 3,
  },
  progressActive: {
    backgroundColor: "#0D96D4",
  },
  progressInactive: {
    backgroundColor: "#F1FAFE",
  },
  progressText: {
    fontSize: 14,
    color: "#78716C",
    fontWeight: "500",
    fontFamily: Typography.secondary,
    marginLeft: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#1C1917",
    fontFamily: Typography.primary,
    marginBottom: 8,
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 14,
    color: "#78716C",
    fontFamily: Typography.secondary,
    marginBottom: 40,
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    color: "#1C1917",
    fontWeight: "500",
    fontFamily: Typography.secondary,
  },
  input: {
    height: 56,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 14,
    fontFamily: Typography.secondary,
    color: "#1C1917",
    ...Platform.select({
      web: { outlineStyle: "none" } as WebStyle,
    }),
  },
  select: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 56,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  selectValue: {
    flexDirection: "row",
    alignItems: "center",
  },
  selectFlag: {
    fontSize: 18,
    marginRight: 10,
  },
  selectFlagImage: {
    width: 24,
    height: 18,
    borderRadius: 3,
    marginRight: 10,
  },
  selectText: {
    fontSize: 14,
    color: "#1C1917",
    fontFamily: Typography.secondary,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
    backgroundColor: "#FFFFFF",
  },
  modalContent: {
    width: "100%",
  },
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 24,
    marginTop: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    backgroundColor: "#FFFFFF",
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: "#1C1917",
    fontFamily: Typography.secondary,
    ...Platform.select({
      web: { outlineStyle: "none" } as WebStyle,
    }),
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1C1917",
  },
  modalItem: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 0,
  },
  modalItemSelected: {
    backgroundColor: "#F1FAFE",
  },
  modalItemRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  modalTextGroup: {
    flex: 1,
  },
  modalItemFlag: {
    fontSize: 20,
    marginRight: 12,
  },
  modalFlagImage: {
    width: 24,
    height: 18,
    borderRadius: 3,
    marginRight: 12,
  },
  modalItemText: {
    fontSize: 15,
    color: "#1C1917",
    fontFamily: Typography.secondary,
    fontWeight: "500",
  },
  modalItemCode: {
    fontSize: 13,
    color: "#78716C",
    fontFamily: Typography.secondary,
  },
  currencyModalItemText: {
    flex: 1,
    fontSize: 15,
    color: "#1C1917",
    fontFamily: Typography.secondary,
    fontWeight: "500",
  },
  modalListContent: {
    paddingBottom: 0,
    gap: 4,
  },
});
