import { useEffect, useRef } from "react";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { makeRedirectUri } from "expo-auth-session";
import { Platform } from "react-native";

WebBrowser.maybeCompleteAuthSession();

const redirectUri = makeRedirectUri({
  scheme: "cuttoshape-mobile",
  native: "com.cuttoshape.mobile:/oauthredirect",
});

const selectedGoogleClientId =
  Platform.OS === "ios"
    ? process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
    : Platform.OS === "android"
      ? process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID
      : process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

const googlePlatform =
  Platform.OS === "ios" || Platform.OS === "android" || Platform.OS === "web"
    ? Platform.OS
    : "web";

export const useGoogleAuth = (
  onSuccess: (params: {
    idToken: string;
    accessToken?: string;
    clientId?: string;
    platform: "ios" | "android" | "web";
  }) => Promise<void>,
  onError?: (error: Error) => void,
) => {
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    scopes: ["openid", "profile", "email"],
    selectAccount: true,
    redirectUri,
  });

  const lastResponseRef = useRef<string | null>(null);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    const authenticateWithGoogle = async () => {
      if (response?.type !== "success") return;
      
      const responseId = response.authentication?.accessToken || response.authentication?.idToken;
      if (!responseId || lastResponseRef.current === responseId) return;
      
      lastResponseRef.current = responseId;

      const idToken = response.authentication?.idToken;
      if (!idToken) {
        throw new Error("Google sign-in did not return an ID token.");
      }

      await onSuccessRef.current({
        idToken,
        accessToken: response.authentication?.accessToken,
        clientId: selectedGoogleClientId,
        platform: googlePlatform,
      });
    };

    authenticateWithGoogle().catch((error: unknown) => {
      lastResponseRef.current = null;
      if (error instanceof Error) {
        onErrorRef.current?.(error);
        return;
      }
      onErrorRef.current?.(new Error("Google sign-in failed."));
    });
  }, [response]);

  const signInWithGoogle = async () => {
    return promptAsync(
      Platform.OS === "web"
        ? undefined
        : {
          showInRecents: true,
        },
    );
  };

  return {
    googleRequest: request,
    signInWithGoogle,
    googleClientId: selectedGoogleClientId,
    redirectUri,
  };
};
