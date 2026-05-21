import axios from 'axios';


import { storage } from '../utils/storage';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || "https://toolapi.cuttoshape.com/api";
export const SKIP_AUTH_REDIRECT_HEADER = 'X-Skip-Auth-Redirect';
const CLIENT_IP_KEY = 'client_ip';
const AUTH_401_EXEMPT_PATHS = new Set([
  '/auth/delete-account',
  '/auth/change-password',
  '/auth/recover-account',
]);

const shouldSkipAuthRedirect = (headers?: Record<string, unknown>) => {
  const headerValue =
    headers?.[SKIP_AUTH_REDIRECT_HEADER] ??
    headers?.[SKIP_AUTH_REDIRECT_HEADER.toLowerCase()];

  return headerValue === true || headerValue === 'true';
};

const isAuthRedirectExemptRequest = (config?: {
  headers?: Record<string, unknown>;
  url?: string;
}) => {
  if (shouldSkipAuthRedirect(config?.headers)) {
    return true;
  }

  const url = config?.url;
  if (!url) {
    return false;
  }

  return Array.from(AUTH_401_EXEMPT_PATHS).some((path) => url.endsWith(path));
};

const getSubscriptionUpgradeMessage = (errorData?: Record<string, unknown>) => {
  const code = typeof errorData?.code === "string" ? errorData.code : "";
  const feature = typeof errorData?.feature === "string" ? errorData.feature : "";
  const message =
    typeof errorData?.message === "string"
      ? errorData.message
      : typeof errorData?.error === "string"
        ? errorData.error
        : "";

  if (feature === "analyticsMaxDays") {
    return (
      message ||
      "Your current plan limits analytics history. Upgrade to unlock longer date ranges."
    );
  }

  if (code === "FEATURE_RESTRICTED") {
    return message || "This feature requires a higher plan.";
  }

  if (
    code === "LIMIT_REACHED" ||
    message.toLowerCase().includes("limit reached")
  ) {
    const match = message.match(/(.*?) limit reached \((\d+)\)/i);
    if (match?.[1]) {
      return `You have reached the ${match[1]} limit on your current plan. Upgrade to keep going.`;
    }

    return message || "You have reached a plan limit. Upgrade to continue.";
  }

  return null;
};

const shouldPromptForUpgrade = (errorData?: Record<string, unknown>) => {
  if (!errorData) {
    return false;
  }

  const code = typeof errorData.code === "string" ? errorData.code : "";
  const feature = typeof errorData.feature === "string" ? errorData.feature : "";
  const message =
    typeof errorData.message === "string"
      ? errorData.message
      : typeof errorData.error === "string"
        ? errorData.error
        : "";

  return (
    code === "LIMIT_REACHED" ||
    code === "FEATURE_RESTRICTED" ||
    feature === "analyticsMaxDays" ||
    message.toLowerCase().includes("limit reached") ||
    message.toLowerCase().includes("requires an upgrade")
  );
};

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Token Interceptor
apiClient.interceptors.request.use(
  async (config) => {
    const [token, clientIp] = await Promise.all([
      storage.getItem('auth_token'),
      storage.getItem(CLIENT_IP_KEY),
    ]);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (clientIp) {
      config.headers.Cookie = `client_ip=${clientIp}`;
      config.headers.cookie = `client_ip=${clientIp}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Signout Interceptor
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const skipAuthRedirect = isAuthRedirectExemptRequest(error.config);
    const { useAuthStore } = require('../stores/auth.store');
    const store = useAuthStore.getState();

    // Handle Unauthorized (401)
    if (error.response?.status === 401 && !skipAuthRedirect) {
      await store.handleUnauthorized(
        "Your session has expired. Please sign in again to continue."
      );
    }

    // Handle account deactivation or onboarding required
    if (error.response?.status === 403 && !skipAuthRedirect) {
      const errorData = error.response.data;
      if (errorData?.code === "ACCOUNT_IS_DEACTIVATED") {
        await store.handleUnauthorized(
          errorData.message || "Your account has been deactivated. Please contact support."
        );
      }
      
      if (errorData?.code === "ONBOARDING_REQUIRED") {
        const { user, setUser } = store;
        if (user && user.isOnboarded !== false) {
          setUser({ ...user, isOnboarded: false });
        }
      }

      if (shouldPromptForUpgrade(errorData)) {
        const { useSubscriptionStore } = require("../stores/subscription.store");
        useSubscriptionStore
          .getState()
          .setPricingModalOpen(
            true,
            getSubscriptionUpgradeMessage(errorData) || undefined,
          );
      }
    }

    // Handle generic errors and 404 normalization
    if (error.response?.status === 404) {
      const { useToastStore } = require('../stores/toast.store');
      useToastStore.getState().showToast({
        message: "Something went wrong, please try again.",
        type: 'error'
      });
    } else if (error.response?.data?.message || error.message) {
       // Avoid double toast if it's already handled by auth/subscription
       const isAuthError = error.response?.status === 401 || error.response?.status === 403;
       if (!isAuthError) {
         const { useToastStore } = require('../stores/toast.store');
         useToastStore.getState().showToast({
           message: error.response?.data?.message || "An unexpected error occurred.",
           type: 'error'
         });
       }
    }

    return Promise.reject(error);
  }

);

export default apiClient;
