import React from 'react';
import { TouchableOpacity, StyleSheet, Text, View, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 24,
    bottom: 154,
    zIndex: 9999,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  button: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  pill: {
    height: 52,
    paddingHorizontal: 20,
    borderRadius: 26,
  },
  label: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: Typography.weights.bold,
  },
});

interface FABProps {
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  label?: string;
  visible?: boolean;
  style?: any;
}

export function FAB({ 
  onPress, 
  icon = 'add', 
  label,
  visible = true,
  style
}: FABProps) {
  if (!visible) return null;

  return (
    <TouchableOpacity 
      style={[styles.container, style]} 
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.button, label ? styles.pill : styles.circle]}>
        <Ionicons name={icon} size={24} color={Colors.white} />
        {label && <Text style={styles.label}>{label}</Text>}
      </View>
    </TouchableOpacity>
  );
}
