import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ToastOverlay } from "./Toast";
import { useToastStore } from "../stores/toast.store";

const ANIMATION_DURATION = 250;
const MIN_SHEET_HEIGHT = 400;
const HANDLE_HEIGHT = 28;
const EXPAND_THRESHOLD = 48;

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export const BottomSheetModal: React.FC<BottomSheetModalProps> = ({
  visible,
  onClose,
  children,
}) => {
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { registerModal, unregisterModal } = useToastStore();
  const [isMounted, setIsMounted] = useState(visible);
  const [contentHeight, setContentHeight] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const collapsedMaxHeight = screenHeight * 0.72;
  const maxSheetHeight = screenHeight * 0.9;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(screenHeight)).current;
  const sheetHeight = useRef(new Animated.Value(MIN_SHEET_HEIGHT)).current;
  const currentSheetHeight = useRef(MIN_SHEET_HEIGHT);
  const panStartHeight = useRef(MIN_SHEET_HEIGHT);
  const closeThreshold = screenHeight * 0.18;

  const baseSheetHeight = Math.min(
    collapsedMaxHeight,
    Math.max(
      MIN_SHEET_HEIGHT,
      contentHeight + HANDLE_HEIGHT + Math.max(insets.bottom, 20),
    ),
  );

  useEffect(() => {
    const listenerId = sheetHeight.addListener(({ value }) => {
      currentSheetHeight.current = value;
    });

    return () => {
      sheetHeight.removeListener(listenerId);
    };
  }, [sheetHeight]);

  useEffect(() => {
    if (!isMounted) {
      return;
    }

    if (!isExpanded) {
      sheetHeight.setValue(baseSheetHeight);
    }
  }, [baseSheetHeight, isExpanded, isMounted, sheetHeight]);

  const animateHeight = (toValue: number) => {
    Animated.timing(sheetHeight, {
      toValue,
      duration: ANIMATION_DURATION,
      easing: Easing.out(Easing.ease),
      useNativeDriver: false,
    }).start();
  };

  const animateOpen = () => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: ANIMATION_DURATION,
        easing: Easing.out(Easing.back(0.5)),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animateClose = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: screenHeight,
        duration: ANIMATION_DURATION,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        callback?.();
      }
    });
  };

  const resetToBaseState = () => {
    setIsExpanded(false);
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        damping: 18,
        stiffness: 180,
        mass: 0.9,
        useNativeDriver: true,
      }),
      Animated.timing(sheetHeight, {
        toValue: baseSheetHeight,
        duration: ANIMATION_DURATION,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }),
    ]).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dy) > 6 &&
        Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
      onPanResponderGrant: () => {
        panStartHeight.current = currentSheetHeight.current;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy <= 0 || panStartHeight.current > baseSheetHeight + 1) {
          const nextHeight = Math.max(
            baseSheetHeight,
            Math.min(maxSheetHeight, panStartHeight.current - gestureState.dy),
          );
          sheetHeight.setValue(nextHeight);
          translateY.setValue(0);
          return;
        }

        translateY.setValue(Math.max(0, gestureState.dy));
      },
      onPanResponderRelease: (_, gestureState) => {
        const midpoint = (baseSheetHeight + maxSheetHeight) / 2;

        if (currentSheetHeight.current > baseSheetHeight + 1) {
          const shouldClose =
            gestureState.dy > closeThreshold + 32 && currentSheetHeight.current <= baseSheetHeight + EXPAND_THRESHOLD;

          if (shouldClose) {
            animateClose(() => {
              setIsMounted(false);
              setIsExpanded(false);
              sheetHeight.setValue(baseSheetHeight);
              onClose();
            });
            return;
          }

          const shouldExpand =
            gestureState.dy < -EXPAND_THRESHOLD ||
            currentSheetHeight.current >= midpoint;

          setIsExpanded(shouldExpand);

          Animated.parallel([
            Animated.spring(translateY, {
              toValue: 0,
              damping: 18,
              stiffness: 180,
              mass: 0.9,
              useNativeDriver: true,
            }),
            Animated.timing(sheetHeight, {
              toValue: shouldExpand ? maxSheetHeight : baseSheetHeight,
              duration: ANIMATION_DURATION,
              easing: Easing.out(Easing.ease),
              useNativeDriver: false,
            }),
          ]).start();
          return;
        }

        if (gestureState.dy > closeThreshold || gestureState.vy > 1.1) {
          animateClose(() => {
            setIsMounted(false);
            setIsExpanded(false);
            sheetHeight.setValue(baseSheetHeight);
            onClose();
          });
          return;
        }

        resetToBaseState();
      },
      onPanResponderTerminate: () => {
        const midpoint = (baseSheetHeight + maxSheetHeight) / 2;
        const shouldExpand = currentSheetHeight.current >= midpoint;
        setIsExpanded(shouldExpand);
        animateHeight(
          shouldExpand ? maxSheetHeight : baseSheetHeight,
        );
        Animated.spring(translateY, {
          toValue: 0,
          damping: 18,
          stiffness: 180,
          mass: 0.9,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;

  useEffect(() => {
    if (visible) {
      setIsExpanded(false);
      sheetHeight.setValue(baseSheetHeight);
      translateY.setValue(screenHeight);
      setIsMounted(true);
      const timer = setTimeout(() => {
        animateOpen();
      }, 10);
      return () => clearTimeout(timer);
    }

    if (!isMounted) {
      return;
    }

    animateClose(() => {
      setIsMounted(false);
      setIsExpanded(false);
      sheetHeight.setValue(baseSheetHeight);
    });
  }, [baseSheetHeight, screenHeight, visible]);

  useEffect(() => {
    if (!isMounted) return;

    registerModal();
    return () => {
      unregisterModal();
    };
  }, [isMounted, registerModal, unregisterModal]);

  if (!isMounted) return null;

  const shouldCaptureTouches = visible;

  return (
    <Modal
      visible={isMounted}
      transparent
      statusBarTranslucent
      presentationStyle="overFullScreen"
      hardwareAccelerated
      animationType="none"
      onRequestClose={onClose}
    >
      <View
        style={styles.overlay}
        pointerEvents={shouldCaptureTouches ? "auto" : "none"}
      >
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable
            style={styles.backdropPressable}
            disabled={!shouldCaptureTouches}
            onPress={onClose}
          />
        </Animated.View>

        <Animated.View
          pointerEvents={shouldCaptureTouches ? "auto" : "none"}
          style={{ transform: [{ translateY }] }}
        >
          <Animated.View style={[styles.sheet, { height: sheetHeight, maxHeight: maxSheetHeight }]}>
            <View style={styles.handleContainer} {...panResponder.panHandlers}>
              <View style={styles.handle} />
            </View>

            <View
              style={[
                styles.contentContainer,
                { paddingBottom: Math.max(insets.bottom, 20) },
              ]}
              onLayout={(event) => {
                setContentHeight(event.nativeEvent.layout.height);
              }}
            >
              {children}
            </View>
          </Animated.View>
        </Animated.View>
        <ToastOverlay />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "transparent",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  backdropPressable: {
    flex: 1,
  },
  sheet: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    minHeight: MIN_SHEET_HEIGHT,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 25,
    overflow: "hidden",
  },
  handleContainer: {
    paddingVertical: 12,
    alignItems: "center",
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E7E5E4",
  },
  contentContainer: {
    width: "100%",
    flexGrow: 1,
  },
});
