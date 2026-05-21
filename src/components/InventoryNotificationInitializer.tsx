import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import notificationService from "../services/notification.service";
import {
  useInventoryAlerts,
  useMarkAllInventoryAlertsSeen,
} from "../hooks/useMaterialInventory";
import { useAuthStore } from "../stores/auth.store";
import { useToast } from "./Toast";
import { useFeatureAccess } from "../hooks/useFeatureAccess";

type ExpoNotificationsModule = typeof import("expo-notifications");

let notificationsModule: ExpoNotificationsModule | null = null;
let notificationHandlerConfigured = false;

const canUseExpoNotifications = () => {
  return !(Platform.OS === "android" && Constants.appOwnership === "expo");
};

const getNotifications = () => {
  if (!canUseExpoNotifications()) {
    return null;
  }

  if (!notificationsModule) {
    notificationsModule =
      require("expo-notifications") as ExpoNotificationsModule;
  }

  if (!notificationHandlerConfigured) {
    notificationsModule.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    notificationHandlerConfigured = true;
  }

  return notificationsModule;
};

const getProjectId = () => {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ||
    (Constants as any).easConfig?.projectId
  );
};

async function registerForExpoPushNotifications() {
  if (Platform.OS === "web") {
    return null;
  }

  const Notifications = getNotifications();
  if (!Notifications) {
    return null;
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const currentPermissions = await Notifications.getPermissionsAsync();
  let finalStatus = currentPermissions.status;

  if (finalStatus !== "granted") {
    const requestedPermissions = await Notifications.requestPermissionsAsync();
    finalStatus = requestedPermissions.status;
  }

  if (finalStatus !== "granted") {
    return null;
  }

  const projectId = getProjectId();
  const tokenResponse = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined,
  );

  return tokenResponse.data;
}

export function InventoryNotificationInitializer() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const { showToast } = useToast();
  const { canViewInventory } = useFeatureAccess();
  const initializedUserRef = useRef<string | null>(null);
  const lastAlertSignatureRef = useRef<string | null>(null);
  const alertsEnabled = Boolean(
    isAuthenticated && user?.businessId && canViewInventory,
  );
  const { data: alertsResult } = useInventoryAlerts(
    {
      status: "active",
      unseenOnly: "true",
      limit: "5",
    },
    alertsEnabled,
  );
  const markAllAlertsSeen = useMarkAllInventoryAlertsSeen();

  useEffect(() => {
    if (!isAuthenticated || !user?.id || !user?.businessId) {
      initializedUserRef.current = null;
      return;
    }

    if (initializedUserRef.current === user.id) {
      return;
    }

    initializedUserRef.current = user.id;

    const initializeNotifications = async () => {
      try {
        const token = await registerForExpoPushNotifications();
        if (token) {
          await notificationService.registerExpoToken({
            token,
            platform: Platform.OS as "ios" | "android" | "web",
          });
        }
      } catch (error) {
        console.warn("Failed to register push notification token", error);
      }

    };

    void initializeNotifications();
  }, [isAuthenticated, showToast, user?.businessId, user?.id]);

  useEffect(() => {
    if (!alertsEnabled) {
      lastAlertSignatureRef.current = null;
      return;
    }

    const alerts = alertsResult?.alerts || [];
    if (alerts.length === 0) {
      lastAlertSignatureRef.current = null;
      return;
    }

    const signature = alerts.map((alert) => alert.id).join("|");
    if (lastAlertSignatureRef.current === signature) {
      return;
    }

    lastAlertSignatureRef.current = signature;

    const firstAlert = alerts[0];
    const materialName =
      firstAlert.materialName ||
      firstAlert.metadata?.materialName ||
      "Material";
    const extraCount = alerts.length - 1;

    showToast({
      type: "warning",
      message:
        extraCount > 0
          ? `${materialName} and ${extraCount} other material${extraCount === 1 ? "" : "s"} are low in stock.`
          : `${materialName} is low in stock.`,
    });

    markAllAlertsSeen.mutate();
  }, [alertsEnabled, alertsResult?.alerts, markAllAlertsSeen, showToast]);

  useEffect(() => {
    if (Platform.OS === "web") return;

    const Notifications = getNotifications();
    if (!Notifications) return;

    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const materialId =
          response.notification.request.content.data?.materialId;

        if (typeof materialId === "string" && materialId.length > 0) {
          router.push(`/inventory/${materialId}`);
          return;
        }

        router.push("/inventory");
      },
    );

    return () => subscription.remove();
  }, [router]);

  return null;
}
