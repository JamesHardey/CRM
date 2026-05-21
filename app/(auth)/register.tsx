import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Image,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { Ionicons } from "@expo/vector-icons";
import { TextStyle } from "react-native";
import Svg, { Path, Line } from "react-native-svg";
import { useAuth } from "../../src/hooks/useAuth";
import { useToast } from "../../src/components/Toast";
import { validateEmail, validatePassword } from "../../src/utils/helpers";
import axios from "axios";
import { useGoogleAuth } from "../../src/hooks/useGoogleAuth";
import { goBackWithFallback } from "../../src/utils/flow-navigation";

type WebStyle = TextStyle & { outlineStyle?: string };

const EyeIcon = ({ slashed }: { slashed?: boolean }) => (
  <Svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <Path
      d="M2.72852 12.7468C2.02018 11.8268 1.66602 11.366 1.66602 10.0002C1.66602 8.6335 2.02018 8.17433 2.72852 7.2535C4.14268 5.41683 6.51435 3.3335 9.99935 3.3335C13.4843 3.3335 15.856 5.41683 17.2702 7.2535C17.9785 8.17516 18.3327 8.63433 18.3327 10.0002C18.3327 11.3668 17.9785 11.826 17.2702 12.7468C15.856 14.5835 13.4843 16.6668 9.99935 16.6668C6.51435 16.6668 4.14268 14.5835 2.72852 12.7468Z"
      stroke="#78716C"
      strokeWidth="1.25"
    />
    <Path
      d="M12.5 10C12.5 10.663 12.2366 11.2989 11.7678 11.7678C11.2989 12.2366 10.663 12.5 10 12.5C9.33696 12.5 8.70107 12.2366 8.23223 11.7678C7.76339 11.2989 7.5 10.663 7.5 10C7.5 9.33696 7.76339 8.70107 8.23223 8.23223C8.70107 7.76339 9.33696 7.5 10 7.5C10.663 7.5 11.2989 7.76339 11.7678 8.23223C12.2366 8.70107 12.5 9.33696 12.5 10Z"
      stroke="#78716C"
      strokeWidth="1.25"
    />
    {slashed && (
      <Line
        x1="2.5"
        y1="2.5"
        x2="17.5"
        y2="17.5"
        stroke="#78716C"
        strokeWidth="1.25"
      />
    )}
  </Svg>
);

export default function RegisterScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const { signupMutation, googleSignInMutation } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const hasGoogleClientId = Boolean(
    process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ||
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ||
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  );

  const handleGoogleSuccess = useCallback(
    async ({
      idToken,
      accessToken,
      clientId,
      platform,
    }: {
      idToken: string;
      accessToken?: string;
      clientId?: string;
      platform: "ios" | "android" | "web";
    }) => {
      try {
        await googleSignInMutation.mutateAsync({
          idToken,
          accessToken,
          clientId,
          platform,
        });
      } catch (error) {
        let errorMessage = "Google sign-up failed.";

        if (axios.isAxiosError(error)) {
          errorMessage = error.response?.data?.message || errorMessage;

          const payload = error.response?.data;
          const audienceClaim =
            typeof payload?.cause?.claim === "string"
              ? payload.cause.claim
              : undefined;
          const audienceReason =
            typeof payload?.cause?.reason === "string"
              ? payload.cause.reason
              : undefined;

          if (audienceClaim === "aud" && audienceReason === "check_failed") {
            console.error("Google auth audience verification failed", payload);
            errorMessage = "Google sign-in failed. Please try again.";
          }
        } else if (error instanceof Error) {
          errorMessage = error.message;
        }

        showToast({
          message: errorMessage,
          type: "error",
        });
      }
    },
    [googleSignInMutation, showToast],
  );

  const handleGoogleError = useCallback(
    (error: Error) => {
      showToast({
        message: error.message,
        type: "error",
      });
    },
    [showToast],
  );

  const { googleRequest, signInWithGoogle } = useGoogleAuth(
    handleGoogleSuccess,
    handleGoogleError,
  );

  const handleSignUp = async () => {
    if (!name || !email || !password) {
      showToast({
        message: "Please fill in all required fields.",
        type: "error",
      });
      return;
    }

    if (!validateEmail(email)) {
      showToast({
        message: "Please enter a valid email address.",
        type: "error",
      });
      return;
    }

    if (!validatePassword(password)) {
      showToast({
        message:
          "Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.",
        type: "error",
      });
      return;
    }

    if (password !== confirmPassword) {
      showToast({ message: "Passwords do not match.", type: "error" });
      return;
    }

    try {
      const response = await signupMutation.mutateAsync({
        name,
        email,
        password,
        referralCode,
      });

      if (response.data?.nextStep === "complete_onboarding") {
        router.replace("/welcome");
        return;
      }

      router.push({
        pathname: "/(auth)/verify",
        params: { email, resent: "true" },
      });
    } catch (error) {
      let errorMessage = "Something went wrong during registration.";
      if (axios.isAxiosError(error)) {
        errorMessage = error.response?.data?.message || errorMessage;

        if (errorMessage === "Email not verified") {
          router.push({
            pathname: "/(auth)/verify",
            params: { email },
          });
          return;
        }
      }
      showToast({
        message: errorMessage,
        type: "error",
      });
    }
  };

  const getBorderColor = (field: string) =>
    focusedField === field ? "#0D96D4" : Colors.border;

  const getZIndex = (field: string) => (focusedField === field ? 1 : 0);

  const [isSocialLoading, setIsSocialLoading] = useState(false);

  const handleGoogleSignup = async () => {
    if (!hasGoogleClientId) {
      showToast({
        message: "Google sign-in is not configured yet.",
        type: "error",
      });
      return;
    }
    setIsSocialLoading(true);
    try {
      const result = await signInWithGoogle();

      setIsSocialLoading(false);

      if (result.type === "cancel" || result.type === "dismiss") {
        return;
      }
      if (result.type === "error") {
        showToast({
          message: "Google sign-in failed. Please try again.",
          type: "error",
        });
      }
    } catch (error) {
      setIsSocialLoading(false);
    }
  };

  const showOverlay = isSocialLoading || googleSignInMutation.isPending;
  const handleBack = useCallback(() => {
    goBackWithFallback(router, "/pre-onboarding");
  }, [router]);

  return (
    <View style={styles.container}>
      {showOverlay && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Connecting to Google...</Text>
        </View>
      )}
      <SafeAreaView style={{ flex: 1 }}>
        <StatusBar barStyle="dark-content" />

        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.title}>Create a free account</Text>

            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full name</Text>
                <View
                  style={[
                    styles.inputContainer,
                    {
                      borderColor: getBorderColor("fullname"),
                      zIndex: getZIndex("fullname"),
                    },
                  ]}
                >
                  <TextInput
                    style={styles.input}
                    placeholder="Enter full name"
                    placeholderTextColor="#9CA3AF"
                    onFocus={() => setFocusedField("fullname")}
                    onBlur={() => setFocusedField(null)}
                    value={name}
                    onChangeText={setName}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email</Text>
                <View
                  style={[
                    styles.inputContainer,
                    {
                      borderColor: getBorderColor("email"),
                      zIndex: getZIndex("email"),
                    },
                  ]}
                >
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholderTextColor="#9CA3AF"
                    onFocus={() => setFocusedField("email")}
                    onBlur={() => setFocusedField(null)}
                    value={email}
                    onChangeText={setEmail}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <View
                  style={[
                    styles.passwordContainer,
                    {
                      borderColor: getBorderColor("password"),
                      zIndex: getZIndex("password"),
                    },
                  ]}
                >
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Enter password"
                    secureTextEntry={!showPassword}
                    placeholderTextColor="#9CA3AF"
                    onFocus={() => setFocusedField("password")}
                    onBlur={() => setFocusedField(null)}
                    value={password}
                    onChangeText={setPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                  >
                    <EyeIcon slashed={showPassword} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirm Password</Text>
                <View
                  style={[
                    styles.passwordContainer,
                    {
                      borderColor: getBorderColor("confirmPassword"),
                      zIndex: getZIndex("confirmPassword"),
                    },
                  ]}
                >
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Enter password again"
                    secureTextEntry={!showConfirmPassword}
                    placeholderTextColor="#9CA3AF"
                    onFocus={() => setFocusedField("confirmPassword")}
                    onBlur={() => setFocusedField(null)}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    <EyeIcon slashed={showConfirmPassword} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Referral code (Optional)</Text>
                <View
                  style={[
                    styles.inputContainer,
                    {
                      borderColor: getBorderColor("referral"),
                      zIndex: getZIndex("referral"),
                    },
                  ]}
                >
                  <TextInput
                    style={styles.input}
                    placeholder="Enter referral code"
                    autoCapitalize="characters"
                    placeholderTextColor="#9CA3AF"
                    onFocus={() => setFocusedField("referral")}
                    onBlur={() => setFocusedField(null)}
                    value={referralCode}
                    onChangeText={setReferralCode}
                  />
                </View>
              </View>

              <PrimaryButton
                title={signupMutation.isPending ? "Signing up..." : "Sign up"}
                onPress={handleSignUp}
                disabled={signupMutation.isPending}
              />

              <View style={styles.divider}>
                <View style={styles.line} />
                <Text style={styles.dividerText}>OR</Text>
                <View style={styles.line} />
              </View>

              <TouchableOpacity
                style={[
                  styles.googleButton,
                  (googleSignInMutation.isPending || isSocialLoading) &&
                    styles.googleButtonDisabled,
                ]}
                onPress={handleGoogleSignup}
                disabled={googleSignInMutation.isPending || isSocialLoading}
              >
                <Image
                  source={{
                    uri: "https://www.gstatic.com/images/branding/product/2x/googleg_48dp.png",
                  }}
                  style={styles.googleIcon}
                />
                <Text style={styles.googleButtonText}>Sign up with Google</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Already have a Cuttoshape account?{" "}
              </Text>
              <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
                <Text style={styles.link}>Sign in</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    zIndex: 999,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: "600",
    color: Colors.primary,
    fontFamily: Typography.primary,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === "ios" ? 0 : 20,
    height: 56,
    justifyContent: "center",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: Typography.weights.medium,
    color: Colors.text,
    marginBottom: 32,
    fontFamily: Typography.primary,
    lineHeight: 36,
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: Typography.weights.semibold,
    fontFamily: Typography.secondary,
  },
  inputContainer: {
    height: 56,
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderRadius: 12,
    overflow: "hidden",
  },
  input: {
    flex: 1,
    paddingHorizontal: 16,
    fontSize: 16,
    fontFamily: Typography.secondary,
    color: Colors.text,
    ...Platform.select({
      web: { outlineStyle: "none" } as WebStyle,
    }),
  },

  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  passwordInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: Typography.secondary,
    color: Colors.text,
    height: "100%",
    ...Platform.select({
      web: { outlineStyle: "none" } as WebStyle,
    }),
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 4,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    marginHorizontal: 12,
    color: Colors.textSecondary,
    fontSize: 13,
    fontFamily: Typography.secondary,
    fontWeight: Typography.weights.medium,
  },
  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 56,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  googleButtonDisabled: {
    opacity: 0.6,
  },
  googleIcon: {
    width: 18,
    height: 18,
    marginRight: 10,
  },
  googleButtonText: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: Typography.weights.semibold,
    fontFamily: Typography.primary,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 32,
  },
  footerText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontFamily: Typography.secondary,
  },
  link: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    fontFamily: Typography.secondary,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontFamily: Typography.secondary,
    fontSize: 16,
  },
});
