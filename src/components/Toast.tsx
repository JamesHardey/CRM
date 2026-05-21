import React, { useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Platform,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../theme/colors";
import { Typography } from "../theme/typography";
import { Ionicons } from "@expo/vector-icons";
import { useToastStore } from "../stores/toast.store";

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { visible, duration, hideToast, activeModalCount } = useToastStore();
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startHideAnimation = useCallback(() => {
    hideToast();
  }, [hideToast]);

  useEffect(() => {
    if (visible) {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }

      hideTimeoutRef.current = setTimeout(() => {
        startHideAnimation();
      }, duration);
      return;
    }

    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
  }, [visible, duration, startHideAnimation]);

  useEffect(() => {
    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, []);

  return (
    <>
      {children}
      <Modal
        transparent={true}
        visible={visible && activeModalCount === 0}
        animationType="none"
        statusBarTranslucent={true}
        presentationStyle="overFullScreen"
        hardwareAccelerated={true}
        onRequestClose={startHideAnimation}
      >
        <ToastOverlay />
      </Modal>
    </>
  );
};

export const ToastOverlay: React.FC = () => {
  const { visible, message, type, hideToast } = useToastStore();
  const animation = useRef(new Animated.Value(-100)).current;

  const startHideAnimation = useCallback(() => {
    Animated.timing(animation, {
      toValue: -100,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      hideToast();
    });
  }, [animation, hideToast]);

  useEffect(() => {
    if (visible) {
      Animated.spring(animation, {
        toValue: Platform.OS === "ios" ? 52 : 72,
        useNativeDriver: true,
        bounciness: 8,
      }).start();
    } else {
      animation.setValue(-100);
    }
  }, [visible, message, type, animation]);

  const getIcon = () => {
    switch (type) {
      case "success":
        return "checkmark-circle";
      case "error":
        return "alert-circle";
      case "warning":
        return "warning";
      case "info":
        return "information-circle";
    }
  };

  const getBackgroundColor = () => {
    switch (type) {
      case "success":
        return "#10B981";
      case "error":
        return "#EF4444";
      case "warning":
        return "#F59E0B";
      case "info":
        return "#0D96D4";
    }
  };

  if (!visible) return null;

  return (
    <SafeAreaView style={styles.modalOverlay} pointerEvents="box-none">
      <Animated.View
        pointerEvents="auto"
        style={[
          styles.toastContainer,
          {
            transform: [{ translateY: animation }],
            backgroundColor: getBackgroundColor(),
          },
        ]}
      >
        <View style={styles.toastContent}>
          <Ionicons name={getIcon() as any} size={20} color={Colors.white} />
          <Text style={styles.toastText}>{message}</Text>
          <TouchableOpacity onPress={startHideAnimation} style={styles.closeButton}>
            <Ionicons name="close" size={18} color={Colors.white} />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

// Maintaining backward compatibility for components using the hook
export const useToast = () => {
  const { showToast } = useToastStore();
  return { showToast };
};

const styles = StyleSheet.create({
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    flex: 1,
    backgroundColor: "transparent",
    zIndex: 10000,
    elevation: 10000,
  },
  toastContainer: {
    position: "absolute",
    top: 0,
    left: 16,
    right: 16,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    zIndex: 9999,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  toastContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  toastText: {
    flex: 1,
    color: Colors.white,
    fontSize: 14,
    fontWeight: "600",
    fontFamily: Typography.secondary,
    marginHorizontal: 10,
  },
  closeButton: {
    marginLeft: "auto",
  },
});
