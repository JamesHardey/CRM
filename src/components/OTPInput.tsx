import React, { useRef, useState, useEffect } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
  Platform,
  TextStyle,
} from "react-native";
import { Colors } from "../theme/colors";
import { Typography } from "../theme/typography";

type WebStyle = TextStyle & { outlineStyle?: string };

interface OTPInputProps {
  length?: number;
  value?: string;
  onComplete: (code: string) => void;
}

export const OTPInput: React.FC<OTPInputProps> = ({
  length = 6,
  value = "",
  onComplete: onChange,
}) => {
  const [otp, setOtp] = useState<string[]>(new Array(length).fill(""));
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const inputs = useRef<TextInput[]>([]);

  // Update parent on every internal change
  useEffect(() => {
    onChange(otp.join(""));
  }, [otp]);

  useEffect(() => {
    // Only sync from parent if it's a full-length code (e.g. auto-fill)
    // This prevents the "shifting" issue when deleting middle digits
    if (value && value.length === length && value !== otp.join("")) {
      setOtp(value.split("").slice(0, length));
    }
  }, [length, otp, value]);

  const handleChange = (text: string, index: number) => {
    let clean = text.replace(/[^0-9]/g, "");

    // Handle prepended old value (browser context)
    if (otp[index] !== "" && clean.startsWith(otp[index]) && clean.length > 1) {
        clean = clean.substring(otp[index].length);
    } else if (otp[index] !== "" && clean.endsWith(otp[index]) && clean.length > 1) {
        clean = clean.substring(0, clean.length - otp[index].length);
    }

    // Clearing
    if (clean === "") {
        const newOtp = [...otp];
        newOtp[index] = "";
        setOtp(newOtp);
        return;
    }

    // Pasting multiple digits
    if (clean.length > 1) {
        const pasteData = clean.slice(0, length - index).split("");
        const newOtp = [...otp];
        pasteData.forEach((char, i) => {
            if (index + i < length) newOtp[index + i] = char;
        });
        setOtp(newOtp);
        const nextFocus = Math.min(index + pasteData.length - 1, length - 1);
        inputs.current[nextFocus]?.focus();
        return;
    }

    // Single digit entry or overwrite
    const newOtp = [...otp];
    newOtp[index] = clean;
    setOtp(newOtp);

    // Auto-focus next field
    if (index < length - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number,
  ) => {
    const { key } = e.nativeEvent;

    if (key === "Backspace") {
      // Normal Delete Flow: if box is empty, go back and clear previous
      if (otp[index] === "" && index > 0) {
        const newOtp = [...otp];
        newOtp[index - 1] = "";
        setOtp(newOtp);
        inputs.current[index - 1]?.focus();
      }
    } else if (key === "ArrowLeft" && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (key === "ArrowRight" && index < length - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  return (
    <View style={styles.container}>
      {otp.map((digit, index) => (
        <TextInput
          key={index}
          ref={(ref) => {
            if (ref) inputs.current[index] = ref;
          }}
          style={[
            styles.input,
            (focusedIndex === index || digit !== "") && styles.inputActive,
            Platform.OS === "web" && ({ outlineStyle: "none" } as WebStyle),
          ]}
          keyboardType="number-pad"
          maxLength={length - index}
          value={digit}
          onFocus={() => {
            setFocusedIndex(index);
            // On web, explicitly select all text to make replacement easier
            if (Platform.OS === "web") {
                 inputs.current[index]?.setNativeProps?.({ selection: { start: 0, end: 1 } });
            }
          }}
          onBlur={() => setFocusedIndex(null)}
          onChangeText={(text) => handleChange(text, index)}
          onKeyPress={(e) => handleKeyPress(e, index)}
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          autoFocus={index === 0}
          selectTextOnFocus={true}
          spellCheck={false}
          contextMenuHidden={true}
          caretHidden={Platform.OS === "web"} // Hide caret on web for cleaner "box" feel
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 8, 
  },
  input: {
    width: 48,
    height: 56,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    fontSize: 24,
    fontWeight: "700",
    color: "#1C1917",
    padding: 0,
    textAlign: "center",
    fontFamily: Typography.secondary,
  },
  inputActive: {
    borderColor: "#0D96D4",
    borderWidth: 1.5,
    backgroundColor: Colors.white,
  },

});
