import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../theme/colors";
import { Typography } from "../../theme/typography";
import { MaterialItem } from "../../types/inventory.types";

interface MaterialCardProps {
  material: MaterialItem;
  onPress: (id: string) => void;
}

export const MaterialCard: React.FC<MaterialCardProps> = ({ material, onPress }) => {
  const stock = Number(material.stock ?? material.quantity ?? 0);
  const isLowStock = Boolean(material.lowStock) || stock <= material.reorderLevel;

  return (
    <TouchableOpacity 
      style={styles.container} 
      onPress={() => onPress(material.id)}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>{material.name}</Text>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{material.categoryName || material.category || "uncategorized"}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.statGroup}>
            <Text style={styles.statLabel}>Stock</Text>
            <Text style={styles.statValue}>
              {stock} {material.unit}
            </Text>
          </View>

          <View style={styles.statGroup}>
            <Text style={styles.statLabel}>Reorder at</Text>
            <Text style={styles.statValue}>
              {material.reorderLevel} {material.unit}
            </Text>
          </View>

          {isLowStock && (
            <View style={styles.lowStockBadge}>
              <Ionicons name="warning-outline" size={14} color={Colors.gold} />
              <Text style={styles.lowStockText}>Low Stock</Text>
            </View>
          )}

          <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} style={styles.chevron} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  content: {
    gap: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  name: {
    fontSize: 16,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    flex: 1,
    marginRight: 8,
  },
  categoryBadge: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 24,
  },
  statGroup: {
    gap: 4,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  statValue: {
    fontSize: 14,
    fontWeight: Typography.weights.semibold,
    color: Colors.text,
  },
  lowStockBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FEFCE8",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(193, 155, 46, 0.2)",
    marginLeft: "auto",
    marginRight: 24,
  },
  lowStockText: {
    fontSize: 12,
    fontWeight: Typography.weights.bold,
    color: Colors.gold,
  },
  chevron: {
    position: 'absolute',
    right: 0,
  }
});
