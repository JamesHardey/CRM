import { Stack, usePathname } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Colors } from "../src/theme/colors";
import {
  useFonts,
  Inter_400Regular,
  Inter_600SemiBold,
} from "@expo-google-fonts/inter";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { ToastProvider } from "../src/components/Toast";
import { focusManager, QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../src/stores/auth.store";
import authService from "../src/services/auth.service";
import axios from "axios";
import { LocationInitializer } from "../src/components/LocationInitializer";
import { CurrencyInitializer } from "../src/components/CurrencyInitializer";
import { PricingModal } from "../src/components/subscription/PricingModal";
import { InventoryNotificationInitializer } from "../src/components/InventoryNotificationInitializer";

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      refetchOnMount: "always",
      refetchOnReconnect: true,
      refetchOnWindowFocus: true,
    },
  },
});

const ROUTE_REFRESH_KEYS = [
  ["products"],
  ["product"],
  ["orders"],
  ["order"],
  ["orderStats"],
  ["invoices"],
  ["invoice"],
  ["customers"],
  ["customer"],
  ["business"],
  ["business-banner"],
  ["subscriptionStatus"],
  ["subscriptionPlans"],
  ["subscriptionInvoices"],
  ["analyticsDashboard"],
  ["revenue"],
  ["topProducts"],
  ["orderTrends"],
  ["customerInsights"],
  ["topCustomers"],
  ["vatStats"],
  ["placeOfOrder"],
  ["payments"],
  ["measurements"],
  ["measurement-fields"],
  ["materials"],
  ["material"],
  ["material-categories"],
  ["inventory-stats"],
  ["auth", "me"],
  ["refreshUserAffiliateStatus"],
  ["viewerLocation"],
];

function RouteDataRefresh() {
  const pathname = usePathname();
  const client = useQueryClient();

  useEffect(() => {
    ROUTE_REFRESH_KEYS.forEach((queryKey) => {
      client.invalidateQueries({ queryKey });
    });
  }, [client, pathname]);

  return null;
}


export default function Layout() {
  const { initialize, setUser, handleUnauthorized } = useAuthStore();
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (status) => {
      focusManager.setFocused(status === "active");
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const init = async () => {
      await initialize();
      const { token } = useAuthStore.getState();

      if (token) {
        try {
          const response = await authService.me();
          if (response.data?.user) {
            setUser(response.data.user);
          }
        } catch (error) {
          if (axios.isAxiosError(error) && error.response?.status === 401) {
            await handleUnauthorized();
          } else {
            console.error("Failed to validate persisted session", error);
          }
        }
      }

      setIsAuthReady(true);
    };
    void init();
  }, [handleUnauthorized, initialize, setUser]);

  const [loaded, error] = useFonts({
    Inter: Inter_400Regular,
    "Inter-SemiBold": Inter_600SemiBold,
    Geist: require("../assets/fonts/Geist-VariableFont_wght.ttf"),
  });

  useEffect(() => {
    if ((loaded || error) && isAuthReady) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error, isAuthReady]);

  if (!loaded && !error) {
    return null;
  }

  if (!isAuthReady) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <LocationInitializer />
        <CurrencyInitializer />
        <RouteDataRefresh />
        <ToastProvider>
          <>
            <InventoryNotificationInitializer />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: Colors.background },
              }}
            />
            <PricingModal />
          </>
        </ToastProvider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
