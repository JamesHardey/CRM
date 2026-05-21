import React, { useState } from 'react';
import { View, StyleSheet, Animated } from 'react-native';

interface MediaSkeletonProps {
  width: number | string;
  height: number | string;
  borderRadius?: number;
}

export function MediaSkeleton({ width, height, borderRadius = 12 }: MediaSkeletonProps) {
  const [opacity] = useState(new Animated.Value(1));
  
  React.useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.5,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <Animated.View 
      style={[
        styles.skeleton, 
        { width: width as any, height: height as any, borderRadius, opacity }
      ]} 
    />
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: '#F3F4F6',
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 1,
  },
});
