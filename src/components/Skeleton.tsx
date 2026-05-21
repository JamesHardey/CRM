import React, { useEffect, useRef } from "react";
import {
  Animated,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";

import { Colors } from "../theme/colors";

type SkeletonBlockProps = {
  width?: ViewStyle["width"];
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
};

function useSkeletonOpacity() {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.5,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();

    return () => {
      animation.stop();
    };
  }, [opacity]);

  return opacity;
}

export function SkeletonBlock({
  width = "100%",
  height = 16,
  borderRadius = 12,
  style,
}: SkeletonBlockProps) {
  const opacity = useSkeletonOpacity();
  const blockStyle: ViewStyle = {
    width,
    height,
    borderRadius,
  };

  return (
    <Animated.View
      style={[
        styles.block,
        blockStyle,
        { opacity },
        style,
      ]}
    />
  );
}

export function SkeletonList({
  count = 5,
  withAvatar = false,
  padded = true,
}: {
  count?: number;
  withAvatar?: boolean;
  padded?: boolean;
}) {
  return (
    <View style={[styles.listContainer, padded && styles.listContainerPadded]}>
      {Array.from({ length: count }).map((_, index) => (
        <View key={index} style={styles.card}>
          {withAvatar ? <SkeletonBlock width={48} height={48} borderRadius={24} /> : null}
          <View style={styles.cardContent}>
            <SkeletonBlock width="55%" height={14} />
            <SkeletonBlock width="75%" height={12} style={styles.spaceTop8} />
            <SkeletonBlock width="35%" height={12} style={styles.spaceTop8} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function SkeletonDetail({
  sections = 3,
}: {
  sections?: number;
}) {
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.detailContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heroCard}>
        <SkeletonBlock width="36%" height={14} />
        <SkeletonBlock width="58%" height={30} style={styles.spaceTop12} />
        <SkeletonBlock width="72%" height={12} style={styles.spaceTop12} />
      </View>

      {Array.from({ length: sections }).map((_, index) => (
        <View key={index} style={styles.sectionCard}>
          <SkeletonBlock width="34%" height={14} />
          <SkeletonBlock width="100%" height={44} style={styles.spaceTop16} />
          <SkeletonBlock width="82%" height={44} style={styles.spaceTop12} />
          <SkeletonBlock width="66%" height={44} style={styles.spaceTop12} />
        </View>
      ))}
    </ScrollView>
  );
}

export function SkeletonForm({
  fields = 6,
}: {
  fields?: number;
}) {
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.formContent}
      showsVerticalScrollIndicator={false}
    >
      <SkeletonBlock width="42%" height={18} />
      {Array.from({ length: fields }).map((_, index) => (
        <View key={index} style={styles.fieldGroup}>
          <SkeletonBlock width="30%" height={12} />
          <SkeletonBlock width="100%" height={52} style={styles.spaceTop12} />
        </View>
      ))}
      <SkeletonBlock width="100%" height={52} borderRadius={14} style={styles.spaceTop8} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  block: {
    backgroundColor: "#E7EDF3",
  },
  listContainer: {
    gap: 16,
  },
  listContainerPadded: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    backgroundColor: Colors.white,
  },
  cardContent: {
    flex: 1,
  },
  detailContent: {
    padding: 24,
    gap: 16,
    paddingBottom: 48,
  },
  heroCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    backgroundColor: Colors.white,
    padding: 20,
  },
  sectionCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    backgroundColor: Colors.white,
    padding: 20,
  },
  formContent: {
    padding: 24,
    paddingBottom: 48,
  },
  fieldGroup: {
    marginTop: 20,
  },
  spaceTop8: {
    marginTop: 8,
  },
  spaceTop12: {
    marginTop: 12,
  },
  spaceTop16: {
    marginTop: 16,
  },
});
