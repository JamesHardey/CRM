import { Redirect, Stack, useSegments } from "expo-router";
import { useAuthStore } from "../../src/stores/auth.store";

export default function BusinessOnboardingLayout() {
  const {
    isAuthenticated,
    user,
    hasStartedOnboarding,
    isPublishingOnboarding,
  } = useAuthStore();
  const segments = useSegments();
  const isSuccessScreen =
    (segments as string[]).length > 1 && (segments as string[])[1] === "success";

  if (!isAuthenticated || !user) {
    return <Redirect href="/pre-onboarding" />;
  }

  if (user.emailVerified === false) {
    return (
      <Redirect
        href={{
          pathname: "/(auth)/verify",
          params: { email: user.email },
        }}
      />
    );
  }

  if (user.isOnboarded && !isSuccessScreen && !isPublishingOnboarding) {
    return <Redirect href="/(tabs)" />;
  }

  if (!hasStartedOnboarding && !isSuccessScreen) {
    return <Redirect href="/welcome" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
