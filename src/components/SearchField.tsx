import React, { useState } from "react";
import {
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { Colors } from "../theme/colors";

type SearchFieldProps = TextInputProps & {
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: TextInputProps["style"];
  iconName?: "search" | "search-outline";
  iconSize?: number;
};

export function SearchField({
  containerStyle,
  inputStyle,
  iconName = "search",
  iconSize = 20,
  placeholderTextColor = Colors.textSecondary,
  onFocus,
  onBlur,
  ...props
}: SearchFieldProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View
      style={[
        styles.container,
        containerStyle,
        isFocused && styles.containerFocused,
      ]}
    >
      <Ionicons
        name={iconName}
        size={iconSize}
        color={isFocused ? Colors.primary : Colors.textSecondary}
      />
      <TextInput
        {...props}
        style={[styles.input, inputStyle]}
        placeholderTextColor={placeholderTextColor}
        onFocus={(event) => {
          setIsFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setIsFocused(false);
          onBlur?.(event);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  containerFocused: {
    borderColor: Colors.primary,
  },
  input: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: Colors.text,
  },
});
