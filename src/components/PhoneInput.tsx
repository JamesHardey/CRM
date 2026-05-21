import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Platform,
  TextStyle,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COUNTRIES, Country, DEFAULT_COUNTRY } from "../constants/countries";
import { Typography } from "../theme/typography";
import { getEmojiImageUri } from "../utils/emoji";
import { BottomSheetModal } from "./BottomSheetModal";
import { SearchField } from "./SearchField";

type WebStyle = TextStyle & { outlineStyle?: string };

interface PhoneInputProps {
  label?: string;
  phoneNumber: string;
  onPhoneNumberChange: (text: string) => void;
  selectedCountry: Country;
  onCountryChange: (country: Country) => void;
  helperText?: string;
}

export const PhoneInput: React.FC<PhoneInputProps> = ({
  label,
  phoneNumber,
  onPhoneNumberChange,
  selectedCountry,
  onCountryChange,
  helperText,
}) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const activeCountry =
    selectedCountry?.name ? selectedCountry : DEFAULT_COUNTRY;
  const activeCountryFlagUri = getEmojiImageUri(activeCountry.flag);
  const filteredCountries = COUNTRIES.filter((country) => {
    const query = searchValue.trim().toLowerCase();

    if (!query) {
      return true;
    }

    return (
      country.name.toLowerCase().includes(query) ||
      country.code.toLowerCase().includes(query)
    );
  });
  const sections = useMemo(
    () => [
      activeCountry,
      ...filteredCountries.filter((country) => country.name !== activeCountry.name),
    ],
    [activeCountry, filteredCountries],
  );


  const handlePhoneChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, "");
    onPhoneNumberChange(cleaned);
  };

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[
        styles.inputContainer,
        isFocused && { borderColor: '#0D96D4' }
      ]}>
        <TouchableOpacity
          style={styles.countryCode}
          onPress={() => setIsModalVisible(true)}
          activeOpacity={0.7}
        >
          {activeCountryFlagUri ? (
            <Image
              source={{ uri: activeCountryFlagUri }}
              style={styles.flagImage}
            />
          ) : (
            <Text style={styles.flagText}>{activeCountry.flag}</Text>
          )}
          <Ionicons name="chevron-down" size={12} color="#78716C" />
          <View style={styles.divider} />
          <Text style={styles.countryCodeText}>{activeCountry.code}</Text>
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          placeholder=""
          value={phoneNumber}
          onChangeText={handlePhoneChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          keyboardType="phone-pad"
          placeholderTextColor="#94A3B8"
        />
      </View>

      {helperText && (
        <Text style={styles.helperText}>
          <Ionicons name="information-circle-outline" size={14} color="#78716C" />{" "}
          {helperText}
        </Text>
      )}

      <BottomSheetModal visible={isModalVisible} onClose={() => setIsModalVisible(false)}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select country code</Text>
            <TouchableOpacity onPress={() => setIsModalVisible(false)}>
              <Ionicons name="close" size={24} color="#1C1917" />
            </TouchableOpacity>
          </View>

          <SearchField
            containerStyle={styles.searchWrapper}
            inputStyle={styles.searchInput}
            iconSize={18}
            placeholder="Search country or code"
            placeholderTextColor="#9CA3AF"
            value={searchValue}
            onChangeText={setSearchValue}
          />

          <FlatList
            data={sections}
            keyExtractor={(item) => item.name}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.modalListContent}
            renderItem={({ item }) => {
              const flagUri = getEmojiImageUri(item.flag);
              const isSelected = item.name === activeCountry.name;

              return (
                <TouchableOpacity
                  style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                  onPress={() => {
                    onCountryChange(item);
                    setSearchValue("");
                    setIsModalVisible(false);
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
                      <Ionicons name="checkmark-circle" size={20} color="#0D96D4" />
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    color: "#1C1917",
    fontWeight: "500",
    fontFamily: Typography.secondary,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    height: 56,
    paddingHorizontal: 12,
  },
  countryCode: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingRight: 10,
  },
  flagText: {
    fontSize: 18,
  },
  flagImage: {
    width: 22,
    height: 16,
    borderRadius: 3,
  },
  divider: {
    width: 1,
    height: 16,
    backgroundColor: "#E2E8F0",
    marginHorizontal: 4,
  },
  countryCodeText: {
    fontSize: 14,
    color: "#1C1917",
    fontFamily: Typography.secondary,
    fontWeight: "500",
  },
  input: {
    flex: 1,
    height: "100%",
    paddingHorizontal: 16,
    fontSize: 14,
    fontFamily: Typography.secondary,
    color: "#1C1917",
    ...Platform.select({
      web: { outlineStyle: "none" } as WebStyle,
    }),
  },
  helperText: {
    fontSize: 12,
    color: "#78716C",
    fontFamily: Typography.secondary,
    fontWeight: "400",
    marginTop: 4,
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
  modalListContent: {
    paddingBottom: 0,
    gap: 4,
  },
});
