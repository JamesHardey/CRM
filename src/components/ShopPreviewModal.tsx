import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Image,
} from "react-native";
import { Ionicons, FontAwesome } from "@expo/vector-icons";
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop, Rect } from "react-native-svg";
import { Colors } from "../theme/colors";
import { Typography } from "../theme/typography";

const LightIcon = () => (
  <Svg width="10" height="14" viewBox="0 0 10 14" fill="none">
    <Path
      d="M2.50497 11H7.50497V12H2.50497V11ZM3.50497 13H6.50497V14H3.50497V13ZM5.00497 0C3.67888 0 2.40711 0.526784 1.46943 1.46447C0.531751 2.40215 0.00496692 3.67392 0.00496692 5C-0.0288459 5.72667 0.110354 6.45098 0.411115 7.11335C0.711875 7.77572 1.1656 8.35722 1.73497 8.81C2.23497 9.275 2.50497 9.54 2.50497 10H3.50497C3.50497 9.08 2.94997 8.565 2.40997 8.07C1.94265 7.71213 1.5702 7.24514 1.32526 6.70992C1.08031 6.1747 0.970337 5.58759 1.00497 5C1.00497 3.93913 1.42639 2.92172 2.17654 2.17157C2.92669 1.42143 3.9441 1 5.00497 1C6.06583 1 7.08325 1.42143 7.83339 2.17157C8.58354 2.92172 9.00497 3.93913 9.00497 5C9.03902 5.58802 8.92828 6.17541 8.68244 6.71067C8.43661 7.24592 8.0632 7.71267 7.59497 8.07C7.05997 8.57 6.50497 9.07 6.50497 10H7.50497C7.50497 9.54 7.76997 9.275 8.27497 8.805C8.84394 8.35299 9.29746 7.77235 9.59822 7.11085C9.89898 6.44935 10.0384 5.72589 10.005 5C10.005 4.34339 9.87564 3.69321 9.62436 3.08658C9.37309 2.47995 9.00479 1.92876 8.5405 1.46447C8.07621 1.00017 7.52501 0.631876 6.91838 0.380602C6.31176 0.129329 5.66158 0 5.00497 0Z"
      fill="#D4AF37"
    />
  </Svg>
);

const ProductPlusIcon = () => (
  <Svg width="40" height="40" viewBox="0 0 40 40" fill="none">
    <Path
      d="M20.0007 3.3335C10.7957 3.3335 3.33398 10.7952 3.33398 20.0002C3.33398 29.2052 10.7957 36.6668 20.0007 36.6668C29.2057 36.6668 36.6673 29.2052 36.6673 20.0002C36.6673 10.7952 29.2057 3.3335 20.0007 3.3335ZM28.334 21.6668H21.6673V28.3335H18.334V21.6668H11.6673V18.3335H18.334V11.6668H21.6673V18.3335H28.334V21.6668Z"
      fill="#E7E5E4"
    />
  </Svg>
);

interface ShopPreviewModalProps {
  isVisible: boolean;
  onClose: () => void;
  shopName: string;
  shopAddress: string;
  shopPhone: string;
  shopEmail: string;
  description: string;
  bannerImage?: string | null;
}

export const ShopPreviewModal: React.FC<ShopPreviewModalProps> = ({
  isVisible,
  onClose,
  shopName,
  shopAddress,
  shopPhone,
  shopEmail,
  description,
  bannerImage,
}) => {
  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <TouchableOpacity
          onPress={onClose}
          style={styles.floatingCloseButton}
          activeOpacity={0.7}
        >
          <Ionicons name="close" size={24} color="#1C1917" />
        </TouchableOpacity>

        <ScrollView
          style={styles.modalContent}
          contentContainerStyle={styles.modalScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.previewCard}>
            {/* Banner Area */}
            {bannerImage ? (
              <Image
                source={{ uri: bannerImage }}
                style={styles.previewBanner}
              />
            ) : (
              <View style={styles.previewBanner}>
                <Svg height="100%" width="100%">
                  <Defs>
                    <SvgLinearGradient id="grad" x1="0" y1="0.5" x2="1" y2="0.5">
                      <Stop offset="0" stopColor="#0EA5E9" stopOpacity="1" />
                      <Stop offset="1" stopColor="#FFC52F" stopOpacity="1" />
                    </SvgLinearGradient>
                  </Defs>
                  <Rect height="100%" width="100%" fill="url(#grad)" />
                </Svg>
              </View>
            )}

            {/* Shop Profile Section */}
            <View style={styles.previewProfileHeader}>
              <View style={styles.previewInfo}>
                <Text style={styles.shopNameText}>{shopName}</Text>

                <View style={styles.infoRow}>
                  <Text style={styles.infoText}>{shopAddress}</Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={styles.infoText}>{shopPhone}</Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={styles.infoText}>{shopEmail}</Text>
                </View>

                <View style={styles.previewActions}>
                  <TouchableOpacity
                    style={styles.whatsappButton}
                    activeOpacity={0.8}
                  >
                    <FontAwesome
                      name="whatsapp"
                      size={18}
                      color={Colors.white}
                    />
                    <Text style={styles.whatsappButtonText}>
                      Share on Whatsapp
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.shareButton}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="share-social-outline"
                      size={20}
                      color="#0D96D4"
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* About Section */}
            <View style={styles.previewSection}>
              <Text style={styles.sectionTitle}>About</Text>
              <Text style={styles.sectionContent}>
                {description || ""}
              </Text>
            </View>

            {/* Products Section */}
            <View style={styles.previewSection}>
              <Text style={styles.sectionTitle}>Products</Text>
              <View style={styles.productsGrid}>
                <View style={styles.productPlaceholder}>
                  <ProductPlusIcon />
                  <Text style={styles.placeholderText}>Product 1</Text>
                </View>
                <View style={styles.productPlaceholder}>
                  <ProductPlusIcon />
                  <Text style={styles.placeholderText}>Product 2</Text>
                </View>
              </View>
            </View>

            {/* Quick Tip Footer */}
            <View style={styles.quickTip}>
              <View style={styles.tipIconBox}>
                <LightIcon />
              </View>
              <View style={styles.tipContent}>
                <Text style={styles.tipTitle}>Add products after publishing</Text>
                <Text style={styles.tipText}>
                  You can add photos, prices & details anytime
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF",
  },
  modalCloseButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1C1917",
    fontFamily: Typography.secondary,
  },
  floatingCloseButton: {
    position: "absolute",
    top: 50,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF80",
    zIndex: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  modalContent: {
    flex: 1,
  },
  modalScrollContent: {
    padding: 0,
  },
  previewCard: {
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },
  previewBanner: {
    height: 140,
    width: "100%",
    resizeMode: "cover",
  },
  previewProfileHeader: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 20,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
  },

  previewInfo: {
    gap: 4,
  },
  shopNameText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1C1917",
    fontFamily: Typography.secondary,
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 2,
  },
  infoText: {
    fontSize: 12,
    fontWeight: "400",
    color: "#78716C",
    fontFamily: Typography.secondary,
  },
  previewActions: {
    flexDirection: "row",
    marginTop: 16,
    gap: 12,
  },
  whatsappButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1FAF38",
    height: 44,
    borderRadius: 22,
    gap: 8,
  },
  whatsappButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "500",
    fontFamily: Typography.secondary,
  },
  shareButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F1FAFE",
    alignItems: "center",
    justifyContent: "center",
  },
  previewSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: "#FFFFFF",
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1C1917",
    marginBottom: 8,
    fontFamily: Typography.secondary,
  },
  sectionContent: {
    fontSize: 12,
    fontWeight: "400",
    color: "#78716C",
    lineHeight: 20,
    fontFamily: Typography.secondary,
  },
  productsGrid: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  productPlaceholder: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#E7E5E4",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    gap: 4,
  },
  placeholderText: {
    fontSize: 12,
    color: "#78716C",
    fontFamily: Typography.secondary,
  },
  quickTip: {
    margin: 16,
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    flexDirection: "row",
    gap: 12,
  },
  tipIconBox: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 12,
    fontWeight: "500",
    color: "#1C1917",
    marginBottom: 2,
    fontFamily: Typography.secondary,
  },
  tipText: {
    fontSize: 10,
    fontWeight: "400",
    color: "#78716C",
    lineHeight: 14,
    fontFamily: Typography.secondary,
  },
});
