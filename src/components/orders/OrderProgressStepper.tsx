import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../theme/colors";
import { Typography } from "../../theme/typography";
import type { OrderStatusValue } from "../../types/order.types";

interface OrderProgressStepperProps {
  currentStatus: OrderStatusValue;
  onSubmit: (status: OrderStatusValue) => void;
  onCancel?: () => void;
  loading?: boolean;
}

export const STATUS_STEPS: { value: OrderStatusValue; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const FLOW_ORDER: OrderStatusValue[] = [
  "pending",
  "in_progress",
  "completed",
  "delivered",
];

const getProgress = (status: OrderStatusValue): number => {
  switch (status) {
    case "pending": return 25;
    case "in_progress": return 50;
    case "completed": return 75;
    case "delivered": return 100;
    case "cancelled": return 0;
    default: return 0;
  }
};

type StepState = "done" | "active" | "pending" | "cancelled" | "muted";

export const OrderProgressStepper: React.FC<OrderProgressStepperProps> = ({
  currentStatus,
  onSubmit,
  onCancel,
  loading = false,
}) => {
  const [selectedStatus, setSelectedStatus] = useState<OrderStatusValue>(currentStatus);

  useEffect(() => {
    setSelectedStatus(currentStatus);
  }, [currentStatus]);

  const handleUpdate = () => {
    if (selectedStatus === "cancelled" && onCancel) {
      onCancel();
    } else {
      onSubmit(selectedStatus);
    }
  };

  const getStepState = (step: OrderStatusValue): StepState => {
    // Special handling for cancelled
    if (selectedStatus === "cancelled") {
      if (step === "cancelled") return "cancelled";
      return "muted";
    }

    if (step === "cancelled") {
      return "pending";
    }

    const selectedIndex = FLOW_ORDER.indexOf(selectedStatus);
    const stepIndex = FLOW_ORDER.indexOf(step);

    if (stepIndex === -1 || selectedIndex === -1) return "pending";

    if (stepIndex < selectedIndex) return "done";
    if (stepIndex === selectedIndex) return "active";
    return "pending";
  };

  const renderDot = (state: StepState) => {
    if (state === "cancelled") {
      return (
        <View style={[styles.dot, { backgroundColor: "#EF4444" }]}>
          <Ionicons name="close" size={12} color="white" />
        </View>
      );
    }

    if (state === "done") {
      return (
        <View style={[styles.dot, { backgroundColor: "#10B981" }]}>
          <Ionicons name="checkmark" size={12} color="white" />
        </View>
      );
    }

    if (state === "active") {
      return (
        <View style={[styles.dot, { backgroundColor: Colors.gold }]}>
          <View style={styles.innerDot} />
        </View>
      );
    }

    if (state === "muted") {
      return <View style={[styles.dot, { backgroundColor: "rgba(209, 213, 219, 0.6)" }]} />;
    }

    return <View style={[styles.dot, { backgroundColor: "#D1D5DB" }]} />;
  };

  const progress = getProgress(selectedStatus);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Order Progress</Text>
        <Text style={styles.progressText}>{progress}%</Text>
      </View>

      <View style={styles.progressBarBg}>
        <View style={[styles.progressBarFill, { width: `${progress}%`, backgroundColor: Colors.gold }]} />
      </View>

      <View style={styles.stepsContainer}>
        {STATUS_STEPS.map((step) => {
          const state = getStepState(step.value);
          const isTerminal = currentStatus === "delivered" || currentStatus === "cancelled";
          const isCompleted = currentStatus === "completed";

          let isOptionDisabled = loading || isTerminal;

          if (isCompleted) {
            if (step.value !== "delivered" && step.value !== "completed") {
              isOptionDisabled = true;
            }
          }

          const currentIdx = FLOW_ORDER.indexOf(currentStatus);
          const stepIdx = FLOW_ORDER.indexOf(step.value);
          if (
            currentIdx !== -1 &&
            stepIdx !== -1 &&
            stepIdx < currentIdx &&
            currentStatus !== "cancelled"
          ) {
            isOptionDisabled = true;
          }

          const isSelected = selectedStatus === step.value;

          return (
            <TouchableOpacity
              key={step.value}
              disabled={isOptionDisabled}
              onPress={() => setSelectedStatus(step.value)}
              style={[
                styles.stepItem,
                !isOptionDisabled && isSelected && styles.stepItemSelected,
                isOptionDisabled && { opacity: 0.6 }
              ]}
            >
              {renderDot(state)}
              <Text style={[
                styles.stepLabel,
                state === "muted" || isOptionDisabled ? styles.textMuted : 
                state === "cancelled" ? styles.textCancelled : 
                state === "active" ? { color: Colors.gold, fontWeight: Typography.weights.bold } :
                styles.textNormal
              ]}>
                {step.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        onPress={handleUpdate}
        disabled={
          loading ||
          selectedStatus === currentStatus ||
          currentStatus === "delivered" ||
          currentStatus === "cancelled"
        }
        style={[
          styles.updateBtn,
          (loading || selectedStatus === currentStatus || currentStatus === "delivered" || currentStatus === "cancelled") 
            ? styles.updateBtnDisabled : styles.updateBtnActive
        ]}
      >
        {loading ? (
          <ActivityIndicator color="white" size="small" />
        ) : (
          <Text style={styles.updateBtnText}>Update Status</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 0,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: Typography.weights.semibold,
    color: Colors.text,
  },
  progressText: {
    fontSize: 12,
    fontWeight: Typography.weights.medium,
    color: Colors.textSecondary,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 4,
    marginBottom: 20,
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  stepsContainer: {
    gap: 8,
  },
  stepItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
    borderRadius: 10,
    gap: 12,
  },
  stepItemSelected: {
    backgroundColor: "#FFFFFF",
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  innerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "white",
  },
  stepLabel: {
    fontSize: 14,
    fontWeight: Typography.weights.medium,
  },
  textNormal: {
    color: Colors.text,
  },
  textMuted: {
    color: Colors.textSecondary,
    opacity: 0.6,
  },
  textCancelled: {
    color: "#EF4444",
  },
  updateBtn: {
    marginTop: 20,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  updateBtnActive: {
    backgroundColor: Colors.primary,
  },
  updateBtnDisabled: {
    backgroundColor: "#F5F5F4",
  },
  updateBtnText: {
    color: "white",
    fontSize: 14,
    fontWeight: Typography.weights.bold,
  },
});
