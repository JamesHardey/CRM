import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader } from "../../src/components/AppHeader";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import { useAuthStore } from "../../src/stores/auth.store";
import { goBackWithFallback } from "../../src/utils/flow-navigation";
import { ProfileIcon } from "../../src/components/icons/DashboardIcons";
import { PasswordIcon } from "../../src/components/icons/CustomIcons";

function AccountMenuItem({
  icon,
  label,
  onPress,
  destructive = false,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.menuItem, destructive && styles.menuItemDanger]}
      onPress={onPress}
    >
      <View style={styles.menuItemLeft}>
        <View style={[styles.iconBox, destructive && styles.iconBoxDanger]}>
          {icon}
        </View>
        <Text style={[styles.menuLabel, destructive && styles.menuLabelDanger]}>
          {label}
        </Text>
      </View>
      <Ionicons
        name="chevron-forward"
        size={20}
        color={destructive ? "#B91C1C" : Colors.textSecondary}
      />
    </TouchableOpacity>
  );
}

export default function ManageAccountScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Manage My Account"
        onBack={() => goBackWithFallback(router, "/(tabs)/more")}
      />

      <View style={styles.content}>
        <Text style={styles.pageTitle}>Manage Your Account</Text>
        <Text style={styles.pageDescription}>
          Update your personal details, manage your password, or remove your
          account if you no longer want to use Cuttoshape.
        </Text>

        <Text style={styles.sectionTitle}>Account</Text>
        <AccountMenuItem
          icon={<ProfileIcon size={20} />}
          label="Edit Profile"
          onPress={() => router.push("/profile/edit")}
        />

        {!user?.socialUser && (
          <AccountMenuItem
            icon={<PasswordIcon />}
            label="Change Password"
            onPress={() => router.push("/profile/change-password")}
          />
        )}

        <Text style={styles.sectionTitle}>Delete Account</Text>
        <AccountMenuItem
          icon={<Ionicons name="trash-outline" size={20} color="#B91C1C" />}
          label="Delete Account"
          destructive
          onPress={() => router.push("/profile/delete-account")}
        />
        <Text style={styles.footnote}>
          Deleted owner accounts can still be recovered by signing in again
          within 30 days.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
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
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: Typography.weights.bold,
    color: Colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: 16,
  },
  menuItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    backgroundColor: Colors.white,
    marginBottom: 12,
  },
  menuItemDanger: {
    backgroundColor: Colors.white,
    borderColor: "#F3D4D0",
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F1FAFE",
    alignItems: "center",
    justifyContent: "center",
  },
  iconBoxDanger: {
    backgroundColor: "#FFF5F5",
  },
  menuLabel: {
    fontSize: 14,
    fontWeight: Typography.weights.medium,
    color: Colors.text,
  },
  menuLabelDanger: {
    color: "#B91C1C",
  },
  footnote: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
    color: Colors.textSecondary,
  },
});
