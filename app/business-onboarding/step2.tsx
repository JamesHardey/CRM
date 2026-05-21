import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Platform,
  Image,
  TextStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useToast } from "../../src/components/Toast";
import { Colors } from "../../src/theme/colors";
import axios from "axios";
import { Typography } from "../../src/theme/typography";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { Ionicons } from "@expo/vector-icons";
import { ShopPreviewModal } from "../../src/components/ShopPreviewModal";
import { goBackWithFallback } from "../../src/utils/flow-navigation";
import Svg, { Path, Rect } from "react-native-svg";
import { useAuth } from "../../src/hooks/useAuth";
import { getEmojiImageUri } from "../../src/utils/emoji";
import { useOnboardingStore } from "../../src/stores/onboarding.store";
import { useAuthStore } from "../../src/stores/auth.store";

type WebStyle = TextStyle & { outlineStyle?: string };

const UploadIcon = () => (
  <Svg width="27" height="27" viewBox="0 0 27 27" fill="none">
    <Path
      d="M11.6667 20V6.41667L7.33333 10.75L5 8.33333L13.3333 0L21.6667 8.33333L19.3333 10.75L15 6.41667V20H11.6667ZM3.33333 26.6667C2.41667 26.6667 1.63222 26.3406 0.98 25.6883C0.327777 25.0361 0.00111111 24.2511 0 23.3333V18.3333H3.33333V23.3333H23.3333V18.3333H26.6667V23.3333C26.6667 24.25 26.3406 25.035 25.6883 25.6883C25.0361 26.3417 24.2511 26.6678 23.3333 26.6667H3.33333Z"
      fill="#78716C"
    />
  </Svg>
);

const AlertIcon = () => (
  <Svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <Path
      d="M6 10H7.33333V6H6V10ZM7.142 4.47533C7.26956 4.34733 7.33333 4.18889 7.33333 4C7.33333 3.81111 7.26933 3.65289 7.14133 3.52533C7.01333 3.39778 6.85511 3.33378 6.66667 3.33333C6.47822 3.33289 6.32 3.39689 6.192 3.52533C6.064 3.65378 6 3.812 6 4C6 4.188 6.064 4.34644 6.192 4.47533C6.32 4.60422 6.47822 4.668 6.66667 4.66667C6.85511 4.66533 7.01356 4.60133 7.142 4.47467M6.66667 13.3333C5.74445 13.3333 4.87778 13.1582 4.06667 12.808C3.25556 12.4578 2.55 11.9829 1.95 11.3833C1.35 10.7838 0.875112 10.0782 0.525334 9.26667C0.175556 8.45511 0.000445288 7.58844 8.43882e-07 6.66667C-0.000443601 5.74489 0.174668 4.87822 0.525334 4.06667C0.876001 3.25511 1.35089 2.54956 1.95 1.95C2.54911 1.35044 3.25467 0.875556 4.06667 0.525333C4.87867 0.175111 5.74533 0 6.66667 0C7.588 0 8.45467 0.175111 9.26667 0.525333C10.0787 0.875556 10.7842 1.35044 11.3833 1.95C11.9824 2.54956 12.4576 3.25511 12.8087 4.06667C13.1598 4.87822 13.3347 5.74489 13.3333 6.66667C13.332 7.58844 13.1569 8.45511 12.808 9.26667C12.4591 10.0782 11.9842 10.7838 11.3833 11.3833C10.7824 11.9829 10.0769 12.458 9.26667 12.8087C8.45644 13.1593 7.58978 13.3342 6.66667 13.3333ZM6.66667 12C8.15556 12 9.41667 11.4833 10.45 10.45C11.4833 9.41667 12 8.15556 12 6.66667C12 5.17778 11.4833 3.91667 10.45 2.88333C9.41667 1.85 8.15556 1.33333 6.66667 1.33333C5.17778 1.33333 3.91667 1.85 2.88333 2.88333C1.85 3.91667 1.33333 5.17778 1.33333 6.66667C1.33333 8.15556 1.85 9.41667 2.88333 10.45C3.91667 11.4833 5.17778 12 6.66667 12Z"
      fill="#78716C"
    />
  </Svg>
);

export default function BusinessOnboardingStep2() {
  const router = useRouter();
  const { showToast } = useToast();
  const { onboardMutation } = useAuth();
  const { user, setHasStartedOnboarding, setIsPublishingOnboarding } =
    useAuthStore();
  const { draft, isHydrated, initialize, setDraft, resetDraft } =
    useOnboardingStore();
  const [isPreviewVisible, setIsPreviewVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const eyesEmojiUri = getEmojiImageUri("👀");

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (isHydrated && !draft.businessName.trim()) {
      router.replace("/business-onboarding/step1");
    }
  }, [draft.businessName, isHydrated, router]);

  const handlePublish = async () => {
    if (isPublishing) {
      return;
    }

    setIsPublishing(true);
    setIsPublishingOnboarding(true);

    try {
      await onboardMutation.mutateAsync({
        businessName: draft.businessName.trim(),
        country: draft.country,
        address: draft.address.trim() || undefined,
        phone: draft.phoneNumber
          ? `${draft.countryCode}${draft.phoneNumber}`
          : undefined,
        currency: draft.currency,
        referralCode: draft.referralCode.trim() || undefined,
        description: draft.description.trim() || undefined,
        bannerImageUri: draft.bannerImageUri,
      });

      await resetDraft();
      await setHasStartedOnboarding(false);
      router.replace("/business-onboarding/success");
    } catch (error) {
      setIsPublishing(false);
      setIsPublishingOnboarding(false);
      let errorMessage = "Failed to publish your shop.";
      if (axios.isAxiosError(error)) {
        errorMessage = error.response?.data?.message || errorMessage;
      }
      showToast({
        message: errorMessage,
        type: "error",
      });
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 1],
      quality: 1,
    });

    if (!result.canceled) {
      await setDraft({ bannerImageUri: result.assets[0].uri });
    }
  };

  const removeImage = () => {
    void setDraft({ bannerImageUri: null });
  };

  const handleBack = () => {
    setIsPublishingOnboarding(false);
    goBackWithFallback(router, "/business-onboarding/step1");
  };

  if (!isHydrated) {
    return null;
  }

  const shopName = draft.businessName;
  const shopAddress = draft.address;
  const shopPhone = [draft.countryCode, draft.phoneNumber]
    .filter(Boolean)
    .join(" ");
  const shopEmail = user?.email || "";

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1C1917" />
        </TouchableOpacity>
        <Text style={styles.progressText}>Step 2 of 2</Text>
      </View>

      <View style={styles.progressContainer}>
        <View style={[styles.progressLine, styles.progressActive]} />
        <View style={[styles.progressLine, styles.progressActive]} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Set up your shop</Text>
        <Text style={styles.subtitle}>
          This is the link you’ll share with customers to receive orders
        </Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Shop Banner (Optional)</Text>
          <TouchableOpacity
            style={[
              styles.bannerPlaceholder,
              draft.bannerImageUri && styles.bannerActive,
            ]}
            onPress={pickImage}
            activeOpacity={0.7}
          >
            {draft.bannerImageUri ? (
              <View style={styles.imageWrapper}>
                <Image
                  source={{ uri: draft.bannerImageUri }}
                  style={styles.bannerImage}
                />
                <View style={styles.imageOverlay}>
                  <TouchableOpacity
                    style={styles.overlayButton}
                    onPress={pickImage}
                  >
                    <Text style={styles.overlayButtonText}>Change</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.overlayButton, styles.removeButton]}
                    onPress={removeImage}
                  >
                    <Text
                      style={[
                        styles.overlayButtonText,
                        styles.removeButtonText,
                      ]}
                    >
                      Remove
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <>
                <View style={StyleSheet.absoluteFill}>
                  <Svg height="100%" width="100%">
                    <Rect
                      x="0.5"
                      y="0.5"
                      width="99.5%"
                      height="99.5%"
                      rx="16"
                      ry="16"
                      fill="transparent"
                      stroke="#E7E5E4"
                      strokeWidth="1"
                      strokeDasharray="8 8"
                    />
                  </Svg>
                </View>
                <View style={styles.uploadContent}>
                  <UploadIcon />
                  <Text style={styles.uploadTitle}>Upload banner image</Text>
                  <Text style={styles.uploadSubtitle}>
                    Recommended: 1200×400
                  </Text>
                </View>
              </>
            )}
          </TouchableOpacity>
          <View style={styles.helperRow}>
            <AlertIcon />
            <Text style={styles.helperText}>
              Add a banner to make your shop stand out.
            </Text>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Shop description</Text>
          <TextInput
            style={[
              styles.textArea,
              isFocused && { borderColor: "#0D96D4" },
            ]}
            placeholder="Tell customers what you specialize in"
            placeholderTextColor="#A8A29E"
            multiline
            numberOfLines={4}
            value={draft.description}
            onChangeText={(value) => void setDraft({ description: value })}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            textAlignVertical="top"
          />
        </View>

        <View style={styles.previewSectionHeader}>
          <Text style={styles.previewTitle}>Shop Preview</Text>
          <View style={styles.previewHintRow}>
            {eyesEmojiUri ? (
              <Image source={{ uri: eyesEmojiUri }} style={styles.previewHintEmoji} />
            ) : null}
            <Text style={styles.previewHintTextText}>
              How customers see your shop
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.previewTrigger}
          onPress={() => setIsPreviewVisible(true)}
          activeOpacity={0.7}
        >
          <Ionicons name="eye-outline" size={20} color={Colors.primary} />
          <Text style={styles.previewTriggerText}>Preview Shop</Text>
        </TouchableOpacity>

        <View style={styles.publishSection}>
          <PrimaryButton
            title={isPublishing ? "Publishing..." : "Publish My Shop"}
            onPress={handlePublish}
            disabled={isPublishing}
          />
        </View>
      </ScrollView>

      <ShopPreviewModal
        isVisible={isPreviewVisible}
        onClose={() => setIsPreviewVisible(false)}
        shopName={shopName}
        shopAddress={shopAddress}
        shopPhone={shopPhone}
        shopEmail={shopEmail}
        description={draft.description}
        bannerImage={draft.bannerImageUri}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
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
  progressText: {
    fontSize: 14,
    color: "#78716C",
    fontWeight: "500",
    fontFamily: Typography.secondary,
    marginLeft: 28,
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
    backgroundColor: "#F1FAFE",
  },
  progressActive: {
    backgroundColor: "#0D96D4",
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: "#1C1917",
    fontFamily: Typography.primary,
    marginBottom: 8,
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 14,
    color: "#78716C",
    fontFamily: Typography.secondary,
    marginBottom: 32,
    lineHeight: 20,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    color: "#1C1917",
    fontWeight: "400",
    fontFamily: Typography.secondary,
    marginBottom: 8,
  },
  bannerPlaceholder: {
    height: 140,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  bannerActive: {
    borderStyle: "solid",
  },
  imageWrapper: {
    width: "100%",
    height: "100%",
  },
  bannerImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imageOverlay: {
    position: "absolute",
    top: 20,
    right: 16,
    flexDirection: "row",
    gap: 8,
  },
  overlayButton: {
    backgroundColor: Colors.white,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  overlayButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.primary,
    fontFamily: Typography.secondary,
  },
  removeButton: {
    borderColor: "#FEE2E2",
  },
  removeButtonText: {
    color: "#EF4444",
  },
  uploadContent: {
    alignItems: "center",
    gap: 8,
  },
  uploadTitle: {
    fontSize: 14,
    color: "#1C1917",
    fontFamily: Typography.secondary,
    marginTop: 4,
  },
  uploadSubtitle: {
    fontSize: 12,
    color: "#78716C",
    fontFamily: Typography.secondary,
  },
  helperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  helperText: {
    fontSize: 12,
    color: "#78716C",
    fontFamily: Typography.secondary,
    fontWeight: "400",
  },
  textArea: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E7E5E4",
    borderRadius: 12,
    padding: 16,
    fontSize: 14,
    fontFamily: Typography.secondary,
    color: "#1C1917",
    minHeight: 120,
    ...Platform.select({
      web: { outlineStyle: "none" } as WebStyle,
    }),
  },
  previewSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 12,
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1C1917",
    fontFamily: Typography.secondary,
  },
  previewHintRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  previewHintTextText: {
    fontSize: 12,
    color: "#78716C",
    fontFamily: Typography.secondary,
  },
  previewHintEmoji: {
    width: 16,
    height: 16,
  },
  previewTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F0F9FF",
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#BAE6FD",
    gap: 8,
  },
  previewTriggerText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.primary,
    fontFamily: Typography.secondary,
  },
  publishSection: {
    marginTop: 24,
    marginBottom: 40,
  },
});
