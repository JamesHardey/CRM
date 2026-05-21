import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Colors } from "../../src/theme/colors";
import { Typography } from "../../src/theme/typography";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import subscriptionService from "../../src/services/subscription.service";
import { useSubscription } from "../../src/hooks/useSubscription";
import { getSubscriptionReference } from "../../src/utils/subscription";

type VerificationState = "verifying" | "success" | "error";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function SubscriptionCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    payment?: string | string[];
    reference?: string | string[];
    trxref?: string | string[];
    session_id?: string | string[];
  }>();
  const queryClient = useQueryClient();
  const { refreshSubscription } = useSubscription();
  const [state, setState] = useState<VerificationState>("verifying");
  const [message, setMessage] = useState("Confirming your payment...");

  const reference = getSubscriptionReference(params);

  const verifyPayment = useCallback(async () => {
    if (!reference) {
      setState("error");
      setMessage("We could not find your payment reference.");
      return;
    }

    setState("verifying");
    setMessage("Confirming your payment...");

    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const response = await subscriptionService.verify(reference);

        if (response?.status === "success") {
          await queryClient.invalidateQueries({ queryKey: ["subscriptionStatus"] });
          await refreshSubscription();
          setState("success");
          setMessage("Your payment was successful and premium access is now active.");
          return;
        }

        if (response?.status === "pending") {
          setMessage("Payment received. Waiting for confirmation from the provider...");
          await delay(2500);
          continue;
        }
      } catch (error: any) {
        if (attempt === 4) {
          setState("error");
          setMessage(
            error?.response?.data?.message ||
              error?.message ||
              "Verification is still pending. Please check again in a moment.",
          );
          return;
        }
      }
    }

    setState("error");
    setMessage("Verification is still in progress. Please check again in a moment.");
  }, [queryClient, reference, refreshSubscription]);

  useEffect(() => {
    void verifyPayment();
  }, [verifyPayment]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {state === "verifying" ? (
          <>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.title}>Confirming your payment</Text>
            <Text style={styles.message}>{message}</Text>
          </>
        ) : null}

        {state === "success" ? (
          <>
            <View style={[styles.iconCircle, styles.successCircle]}>
              <Text style={styles.successIcon}>✓</Text>
            </View>
            <Text style={styles.title}>Premium unlocked</Text>
            <Text style={styles.message}>{message}</Text>
            <PrimaryButton
              title="Go to Subscription"
              onPress={() => router.replace("/profile/subscription")}
              style={styles.primaryButton}
            />
          </>
        ) : null}

        {state === "error" ? (
          <>
            <View style={[styles.iconCircle, styles.pendingCircle]}>
              <Text style={styles.pendingIcon}>!</Text>
            </View>
            <Text style={styles.title}>Still processing</Text>
            <Text style={styles.message}>{message}</Text>
            <PrimaryButton
              title="Check Status"
              onPress={() => void verifyPayment()}
              style={styles.primaryButton}
            />
            <TouchableOpacity onPress={() => router.replace("/profile/subscription")}>
              <Text style={styles.secondaryAction}>Back to Subscription</Text>
            </TouchableOpacity>
          </>
        ) : null}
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
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  successCircle: {
    backgroundColor: "#DCFCE7",
  },
  pendingCircle: {
    backgroundColor: "#FEF3C7",
  },
  successIcon: {
    color: "#15803D",
    fontSize: 32,
    fontWeight: Typography.weights.bold,
  },
  pendingIcon: {
    color: "#B45309",
    fontSize: 32,
    fontWeight: Typography.weights.bold,
  },
  title: {
    fontSize: 24,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    marginTop: 20,
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    lineHeight: 22,
    color: Colors.textSecondary,
    textAlign: "center",
    maxWidth: 320,
  },
  primaryButton: {
    marginTop: 24,
  },
  secondaryAction: {
    marginTop: 16,
    fontSize: 14,
    fontWeight: Typography.weights.medium,
    color: Colors.primary,
  },
});
