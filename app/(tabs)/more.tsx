import React, { useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "../../src/hooks/useAuth";
import { useMe, usePermissions } from "../../src/hooks/useAuth";
import { useAuthStore } from "../../src/stores/auth.store";
import { useSubscription } from "../../src/hooks/useSubscription";
import { useBusiness } from "../../src/hooks/useBusiness";
import { useBusinessBanner } from "../../src/hooks/useBanners";
import { ProfileIcon } from "../../src/components/icons/DashboardIcons";
import {
  HeaderEmailIcon,
  HeaderCallIcon,
  BusinessDetailsIcon,
  TeamManagementIcon,
  SubscriptionIcon,
  AffiliateIcon,
} from "../../src/components/icons/CustomIcons";

export default function MoreScreen() {
  const router = useRouter();
  const {
    activePlan,
    isTrial,
    daysLeft,
    refreshSubscription,
  } = useSubscription();

  useEffect(() => {
    refreshSubscription(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshSubscription(true);
    }, [refreshSubscription]),
  );

  const { logout } = useAuth();
  const storeUser = useAuthStore((state) => state.user);
  const { data: meUser } = useMe();
  const { data: permissions } = usePermissions(!!meUser || !!storeUser);
  const user = meUser || storeUser;
  const isBusinessOwner = !!user?.isBusinessOwner;
  const canViewTeamManagement =
    isBusinessOwner || !!permissions?.team_management?.view;
  const canManageBusiness =
    isBusinessOwner || !!permissions?.business?.edit;

  const { data: business } = useBusiness();
  const { data: banner } = useBusinessBanner();

  const businessName =
    business?.name || user?.businessName || user?.name || "Your account";
  const primaryPhone =
    business?.primaryPhone ||
    (Array.isArray(user?.phone) ? user?.phone[0] : user?.phone);
  const bannerUrl = banner?.imageUrl || business?.bannerImageUrl;

  const openExternalLink = async (url: string) => {
    await Linking.openURL(url);
  };

  const MenuItem = ({ icon, label, onPress }: any) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <View style={styles.menuItemLeft}>
        <View style={styles.iconBox}>
          {icon}
        </View>
        <Text style={styles.menuLabel}>{label}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.userHeader}>
          {bannerUrl ? (
            <Image
              source={{ uri: bannerUrl }}
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <LinearGradient
              colors={["#06425D", "#0D8AC3"]}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
          )}
          <View style={styles.headerOverlay} />

          <View style={styles.avatarBox}>
            <ProfileIcon size={32} />
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{businessName}</Text>
            <View style={styles.infoRow}>
              <HeaderEmailIcon />
              <Text style={styles.userEmail}>{user?.email || "No email"}</Text>
            </View>
            <View style={styles.infoRow}>
              <HeaderCallIcon />
              <Text style={styles.userPhone}>{primaryPhone || "No phone"}</Text>
            </View>
          </View>
        </View>

        <View style={styles.content}>
          <Text style={styles.sectionTitle}>Account</Text>
          <MenuItem
            icon={<Ionicons name="person-circle-outline" size={20} color={Colors.primary} />}
            label="Manage My Account"
            onPress={() => router.push("/profile/manage-account")}
          />

          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Business</Text>
          {canManageBusiness ? (
            <MenuItem
              icon={<BusinessDetailsIcon />}
              label="Edit Business Details"
              onPress={() => router.push("/profile/business-details")}
            />
          ) : null}
          {canViewTeamManagement && (
            <MenuItem
              icon={<TeamManagementIcon />}
              label="Team Management"
              onPress={() => router.push("/team-management")}
            />
          )}
          {isBusinessOwner ? (
            <MenuItem
              icon={<SubscriptionIcon />}
              label="Manage Subscription"
              onPress={() => router.push("/profile/subscription")}
            />
          ) : null}
          <MenuItem
            icon={<AffiliateIcon />}
            label="Affiliate Program"
            onPress={() => router.push("/profile/affiliate")}
          />

          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Legal</Text>
          <MenuItem
            icon={<Ionicons name="shield-checkmark-outline" size={20} color={Colors.primary} />}
            label="Privacy Policy"
            onPress={() =>
              void openExternalLink("https://www.cuttoshape.com/privacy-policy")
            }
          />
          <MenuItem
            icon={<Ionicons name="document-text-outline" size={20} color={Colors.primary} />}
            label="Terms of Service"
            onPress={() =>
              void openExternalLink("https://www.cuttoshape.com/terms-of-service")
            }
          />

          {/* Plan Card */}
          <View style={styles.planCard}>
            <View
              style={[
                styles.planHeader,
                !isBusinessOwner && styles.planHeaderCompact,
              ]}
            >
              <View>
                <Text style={styles.planLabel}>Current Plan</Text>
                <Text style={styles.planName}>
                  {activePlan === "Starter"
                    ? "Starter"
                    : activePlan || "Free Trial"}
                </Text>
              </View>
              {isTrial && activePlan !== "Starter" && (
                <View style={styles.expiryBadge}>
                  <Text style={styles.expiryText}>
                    {daysLeft || 0} days left
                  </Text>
                </View>
              )}
            </View>
            {isBusinessOwner ? (
              <TouchableOpacity
                style={styles.upgradeBtn}
                onPress={() => router.push("/profile/subscription")}
              >
                <Text style={styles.upgradeBtnText}>View Plan Details</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            style={styles.signOutBtn}
            onPress={() => void logout()}
          >
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 140,
  },
  userHeader: {
    backgroundColor: "#0284C7",
    padding: 24,
    paddingTop: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  avatarBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#F1FAFE",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  userInfo: {
    flex: 1,
    gap: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  infoEmoji: {
    width: 16,
    height: 16,
  },
  userName: {
    fontSize: 18,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.8)",
    marginBottom: 2,
  },
  userPhone: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.8)",
  },
  content: {
    padding: 24,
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF",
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
  menuLabel: {
    fontSize: 14,
    fontWeight: Typography.weights.medium,
    color: Colors.text,
  },
  planCard: {
    backgroundColor: "#F0F9FF",
    borderRadius: 16,
    padding: 20,
    marginTop: 32,
    borderWidth: 1,
    borderColor: "#B9E6FE",
  },
  planHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  planHeaderCompact: {
    marginBottom: 0,
  },
  planLabel: {
    fontSize: 12,
    color: "#0284C7",
    marginBottom: 4,
  },
  planName: {
    fontSize: 14,
    fontWeight: Typography.weights.semibold,
    color: "#0369A1",
  },
  expiryBadge: {
    backgroundColor: "#FFFBEB",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FEF3C7",
  },
  expiryText: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
    color: "#B45309",
  },
  upgradeBtn: {
    backgroundColor: Colors.primary,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  upgradeBtnText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
  signOutBtn: {
    marginTop: 40,
    backgroundColor: Colors.white,
    height: 56,
    borderRadius: 100,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: Typography.weights.semibold,
    color: "#FF0000",
  },
  headerOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
});
