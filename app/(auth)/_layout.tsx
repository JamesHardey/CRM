import { Redirect, Stack, useSegments } from "expo-router";
import { useAuthStore } from "../../src/stores/auth.store";

export default function AuthLayout() {
  const { isAuthenticated, user } = useAuthStore();
  const segments = useSegments();
  const isVerifyScreen =
    (segments as string[]).length > 1 && (segments as string[])[1] === "verify";

  if (isAuthenticated && user) {
    if (user.emailVerified === false && !isVerifyScreen) {
      return (
        <Redirect
          href={{
            pathname: "/(auth)/verify",
            params: { email: user.email },
          }}
        />
      );
    }

    if (user.emailVerified && user.isOnboarded === false && !isVerifyScreen) {
      return <Redirect href="/welcome" />;
    }

    if (user.emailVerified && user.isOnboarded) {
      return <Redirect href="/(tabs)" />;
    }
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
