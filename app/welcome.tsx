import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Colors } from "../src/theme/colors";
import { Typography } from "../src/theme/typography";
import { PrimaryButton } from "../src/components/PrimaryButton";
import { SvgXml } from "react-native-svg";
import { getEmojiImageUri } from "../src/utils/emoji";
import { useAuthStore } from "../src/stores/auth.store";

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setHasStartedOnboarding } = useAuthStore();
  const waveEmojiUri = getEmojiImageUri("👋");

  const handleStartSetup = async () => {
    await setHasStartedOnboarding(true);
    router.push("/business-onboarding/step1");
  };

  const infoIconXml = `
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7.33399 11.3335H8.66732V7.3335H7.33399V11.3335ZM8.47599 5.80883C8.60354 5.68083 8.66732 5.52239 8.66732 5.3335C8.66732 5.14461 8.60332 4.98639 8.47532 4.85883C8.34732 4.73127 8.1891 4.66727 8.00065 4.66683C7.81221 4.66639 7.65399 4.73039 7.52599 4.85883C7.39799 4.98727 7.33399 5.1455 7.33399 5.3335C7.33399 5.5215 7.39799 5.67994 7.52599 5.80883C7.65399 5.93772 7.81221 6.0015 8.00065 6.00016C8.1891 5.99883 8.34754 5.93483 8.47599 5.80816M8.00065 14.6668C7.07843 14.6668 6.21176 14.4917 5.40065 14.1415C4.58954 13.7913 3.88399 13.3164 3.28399 12.7168C2.68399 12.1173 2.2091 11.4117 1.85932 10.6002C1.50954 9.78861 1.33443 8.92194 1.33399 8.00016C1.33354 7.07839 1.50865 6.21172 1.85932 5.40016C2.20999 4.58861 2.68487 3.88305 3.28399 3.2835C3.8831 2.68394 4.58865 2.20905 5.40065 1.85883C6.21265 1.50861 7.07932 1.3335 8.00065 1.3335C8.92199 1.3335 9.78865 1.50861 10.6007 1.85883C11.4127 2.20905 12.1182 2.68394 12.7173 3.2835C13.3164 3.88305 13.7915 4.58861 14.1427 5.40016C14.4938 6.21172 14.6687 7.07839 14.6673 8.00016C14.666 8.92194 14.4909 9.78861 14.142 10.6002C13.7931 11.4117 13.3182 12.1173 12.7173 12.7168C12.1164 13.3164 11.4109 13.7915 10.6007 14.1422C9.79043 14.4928 8.92376 14.6677 8.00065 14.6668ZM8.00065 13.3335C9.48954 13.3335 10.7507 12.8168 11.784 11.7835C12.8173 10.7502 13.334 9.48905 13.334 8.00016C13.334 6.51127 12.8173 5.25016 11.784 4.21683C10.7507 3.1835 9.48954 2.66683 8.00065 2.66683C6.51176 2.66683 5.25065 3.1835 4.21732 4.21683C3.18399 5.25016 2.66732 6.51127 2.66732 8.00016C2.66732 9.48905 3.18399 10.7502 4.21732 11.7835C5.25065 12.8168 6.51176 13.3335 8.00065 13.3335Z" fill="#C19B2E"/>
    </svg>
    `;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.hero}>
          <View style={styles.topSection}>
            <View style={styles.titleRow}>
              <Text style={styles.title}>Welcome to Cuttoshape</Text>
              {waveEmojiUri ? (
                <Image
                  source={{ uri: waveEmojiUri }}
                  style={styles.titleEmoji}
                />
              ) : null}
            </View>
            <Text style={styles.subtitle}>
              Let's set up your fashion business in a few simple steps. This
              will only take a few minutes.
            </Text>
          </View>

          <View style={styles.illustrationContainer}>
            <Image
              source={require("../assets/images/welcome.png")}
              style={styles.illustration}
              resizeMode="contain"
            />
          </View>
        </View>

        <View style={styles.infoBox}>
          <SvgXml xml={infoIconXml} />
          <Text style={styles.infoText}>
            You can always update these details later.
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom + 40, 60) },
        ]}
      >
        <PrimaryButton
          title="Start Setup"
          onPress={() => void handleStartSetup()}
          textStyle={styles.buttonText}
        />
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
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 60,
    justifyContent: "space-between",
  },
  hero: {
    width: "100%",
    alignItems: "center",
  },
  topSection: {
    alignItems: "center",
    width: "100%",
    marginBottom: 60,
  },
  illustrationContainer: {
    alignSelf: "center",
    width: 280,
    height: 280,
    alignItems: "center",
    justifyContent: "center",
  },
  illustration: {
    width: "100%",
    height: "100%",
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: "#1C1917",
    textAlign: "center",
    fontFamily: Typography.primary,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: 8,
    flexWrap: "wrap",
  },
  titleEmoji: {
    width: 24,
    height: 24,
  },
  subtitle: {
    fontSize: 14,
    color: "#78716C",
    textAlign: "center",
    fontFamily: Typography.secondary,
    fontWeight: "400",
    lineHeight: 20,
    width: "100%",
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    width: "100%",
    marginBottom: 40,
  },
  infoText: {
    fontSize: 12,
    color: "#C19B2E",
    fontWeight: "500",
    fontFamily: Typography.secondary,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 0,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: Typography.secondary,
  },
});
