import React, { useEffect, useState } from "react";
import {
  View,
  StyleSheet,
  Animated,
  Image,
  Text,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import { Colors } from "../src/theme/colors";
import { useAuthStore } from "../src/stores/auth.store";

export default function SplashScreen() {
  const router = useRouter();
  const { isAuthenticated, user, hasStartedOnboarding } = useAuthStore();
  const [step, setStep] = useState(1);
  const [hasNavigated, setHasNavigated] = useState(false);
  const fadeAnim = useState(new Animated.Value(0))[0];

  useEffect(() => {
    // Initial Blue Splash transition to White Branding
    const blueTimer = setTimeout(() => {
      setStep(2);
    }, 1200);

    return () => clearTimeout(blueTimer);
  }, []);

  useEffect(() => {
    if (step === 2) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }).start();
    }
  }, [fadeAnim, step]);

  useEffect(() => {
    if (step !== 2 || hasNavigated) {
      return;
    }

    const timer = setTimeout(() => {
      setHasNavigated(true);

      if (!isAuthenticated || !user) {
        router.replace("/pre-onboarding");
        return;
      }

      if (user.emailVerified === false) {
        router.replace({
          pathname: "/(auth)/verify",
          params: { email: user.email },
        });
        return;
      }

      if (user.isOnboarded === false) {
        router.replace("/welcome");
        return;
      }

      router.replace("/(tabs)");
    }, 900);

    return () => clearTimeout(timer);
  }, [hasNavigated, hasStartedOnboarding, isAuthenticated, router, step, user]);

  if (step === 1) {
    return (
      <View style={[styles.container, { backgroundColor: Colors.primary }]}>
        <StatusBar barStyle="light-content" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: Colors.white }]}>
      <StatusBar barStyle="dark-content" />
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <Image
          source={require("../assets/cuttoshape.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.brandName}>Cuttoshape</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    alignItems: "center",
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: 16,
  },
  brandName: {
    fontSize: 22,
    fontWeight: "600",
    color: "#000000",
    fontFamily: "Geist",
  },
});
