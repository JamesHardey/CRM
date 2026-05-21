import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  StatusBar,
  useWindowDimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { Typography } from "../src/theme/typography";

const ONBOARDING_DATA = [
  {
    id: "1",
    title: "Run your fashion business\nwith clarity",
    description: "Manage customers, orders, and production in one simple app.",
    image: require("../assets/images/onboarding-1.png"),
  },
  {
    id: "2",
    title: "Launch your shop and\nstart earning",
    description:
      "Create your digital storefront and share it with customers in minutes.",
    image: require("../assets/images/onboarding-2.png"),
  },
  {
    id: "3",
    title: "Know your numbers. Grow\nconfidently.",
    description:
      "Track sales so you can make better business decisions every day.",
    image: require("../assets/images/onboarding-3.png"),
  },
];

export default function OnboardingScreen() {
  const [activeIndex, setActiveIndex] = useState(0);
  const router = useRouter();
  const flatListRef = useRef<FlatList>(null);
  const { width, height } = useWindowDimensions();
  const imageHeight = Math.min(height * 0.48, 420);

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setActiveIndex(viewableItems[0].index);
    }
  });

  const scrollToIndex = (index: number) => {
    flatListRef.current?.scrollToOffset({
      offset: index * width,
      animated: true,
    });
  };

  const renderItem = ({ item }: { item: (typeof ONBOARDING_DATA)[0] }) => (
    <View style={[styles.slide, { width }]}> 
      <Image
        source={item.image}
        style={[styles.image, { width, height: imageHeight }]}
        resizeMode="cover"
      />
      <View style={styles.textContainer}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.description}>{item.description}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />
      <View style={styles.listContainer}>
        <FlatList
          ref={flatListRef}
          data={ONBOARDING_DATA}
          renderItem={renderItem}
          horizontal
          pagingEnabled
          bounces={false}
          decelerationRate="fast"
          snapToInterval={width}
          snapToAlignment="start"
          scrollEventThrottle={16}
          showsHorizontalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged.current}
          viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
          keyExtractor={(item) => item.id}
          getItemLayout={(_, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
        />
      </View>

      <View style={styles.footer}>
        <View style={styles.pagination}>
          {ONBOARDING_DATA.map((_, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => scrollToIndex(index)}
              style={styles.dotTouchArea}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.dot,
                  activeIndex === index ? styles.activeDot : styles.inactiveDot,
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.8}
            onPress={() => router.push("/(auth)/register")}
          >
            <Text style={styles.primaryButtonText}>Get started for free</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            activeOpacity={0.8}
            onPress={() => router.push("/(auth)/login")}
          >
            <Text style={styles.secondaryButtonText}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  listContainer: {
    flex: 1,
  },
  slide: {
    alignItems: "center",
  },
  image: {
    maxWidth: "100%",
  },
  textContainer: {
    marginTop: 32,
    alignItems: "center",
    paddingHorizontal: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: "#000000",
    textAlign: "center",
    lineHeight: 32,
    marginBottom: 16,
    fontFamily: Typography.primary,
  },
  description: {
    fontSize: 14,
    color: "#78716C",
    textAlign: "center",
    lineHeight: 20,
    fontFamily: Typography.secondary,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 40,
    marginBottom: 80,
  },
  dotTouchArea: {
    paddingHorizontal: 6,
  },
  dot: {
    height: 8,
    width: 8,
    borderRadius: 4,
  },
  activeDot: {
    backgroundColor: "#0D96D4",
  },
  inactiveDot: {
    backgroundColor: "#E5E7EB",
  },
  buttonContainer: {
    gap: 12,
  },
  primaryButton: {
    height: 56,
    backgroundColor: "#0D96D4",
    borderRadius: 100,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    fontFamily: Typography.primary,
  },
  secondaryButton: {
    height: 56,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  secondaryButtonText: {
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "600",
    fontFamily: Typography.primary,
  },
});
