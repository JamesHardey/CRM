import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader } from "../../src/components/AppHeader";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import { useAuth } from "../../src/hooks/useAuth";
import { useAuthStore } from "../../src/stores/auth.store";
import { useToast } from "../../src/components/Toast";
import { goBackWithFallback } from "../../src/utils/flow-navigation";

export default function DeleteAccountScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const user = useAuthStore((state) => state.user);
  const { deleteAccountMutation, logout } = useAuth();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const requiresPassword = useMemo(() => !user?.socialUser, [user?.socialUser]);

  const handleDeleteAccount = async () => {
    if (requiresPassword && !password.trim()) {
      showToast({
        type: "error",
        message: "Please enter your password to continue.",
      });
      return;
    }

    try {
      await deleteAccountMutation.mutateAsync(password.trim() || undefined);
      await logout();
      showToast({
        type: "success",
        message:
          "Account deletion has been scheduled. You can recover it by signing in again within 30 days.",
      });
      router.replace("/login");
    } catch (error: any) {
      showToast({
        type: "error",
        message: error?.message || "Failed to delete account.",
      });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Delete Account"
        onBack={() => goBackWithFallback(router, "/(tabs)/more")}
      />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>Delete Your Account</Text>
        <Text style={styles.pageDescription}>
          This will remove your account and business from active use. If you
          change your mind, you can recover everything by signing in again
          within 30 days.
        </Text>

        <View style={styles.summaryPanel}>
          <Text style={styles.summaryTitle}>What happens next</Text>
          <View style={styles.summaryItem}>
            <View style={styles.summaryDot} />
            <Text style={styles.summaryText}>
              Your account, business data, staff access, orders, invoices, and
              inventory will be hidden from active use.
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <View style={styles.summaryDot} />
            <Text style={styles.summaryText}>
              You can recover the account by signing in again within 30 days.
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <View style={styles.summaryDot} />
            <Text style={styles.summaryText}>
              After 30 days, the deletion becomes permanent.
            </Text>
          </View>
        </View>

        {requiresPassword ? (
          <View style={styles.formGroup}>
            <Text style={styles.sectionTitle}>Confirm With Password</Text>
            <Text style={styles.sectionDescription}>
              Enter your password to confirm this action.
            </Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="Enter your password"
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowPassword((prev) => !prev)}
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={Colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.inlineNote}>
            <Text style={styles.inlineNoteText}>
              You signed in with Google, so password confirmation is not
              required for this step.
            </Text>
          </View>
        )}

        <PrimaryButton
          title={
            deleteAccountMutation.isPending
              ? "Deleting Account..."
              : "Delete My Account"
          }
          onPress={handleDeleteAccount}
          style={styles.deleteButton}
          disabled={deleteAccountMutation.isPending}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  pageTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginBottom: 8,
  },
  pageDescription: {
    fontSize: 14,
    lineHeight: 22,
    color: Colors.textSecondary,
    marginBottom: 24,
  },
  summaryPanel: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    padding: 18,
    marginBottom: 28,
    gap: 14,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: Typography.weights.semibold,
    color: Colors.text,
  },
  summaryItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  summaryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#D97706",
    marginTop: 7,
  },
  summaryText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: Colors.textSecondary,
  },
  formGroup: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: Typography.weights.bold,
    color: Colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
  },
  input: {
    flex: 1,
    height: 52,
    paddingHorizontal: 16,
    fontSize: 14,
    color: Colors.text,
  },
  eyeIcon: {
    padding: 12,
  },
  inlineNote: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 16,
    marginBottom: 24,
  },
  inlineNoteText: {
    fontSize: 13,
    lineHeight: 20,
    color: Colors.textSecondary,
  },
  deleteButton: {
    marginTop: 8,
    backgroundColor: "#DC2626",
  },
});
