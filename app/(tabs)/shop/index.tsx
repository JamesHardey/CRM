import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Modal,
  TouchableWithoutFeedback,
  Animated,
  Share,
  Alert,
  RefreshControl,
} from "react-native";
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Colors } from "../../../src/theme/colors";
import { Typography } from "../../../src/theme/typography";
import { Ionicons } from "@expo/vector-icons";
import { useProducts } from "../../../src/hooks/useInventory";
import { useBusiness } from "../../../src/hooks/useBusiness";
import { useCurrencyStore } from "../../../src/stores/currency.store";
import { getCurrencySymbol } from "../../../src/utils/currency";
import { CurrencyToggler } from "../../../src/components/CurrencyToggler";
import { CurrencySelector } from "../../../src/components/CurrencySelector";
import { FAB } from "../../../src/components/FAB";
import { ProductItem } from "../../../src/types/domain.types";
import { MediaSkeleton } from "../../../src/components/MediaSkeleton";
import * as Clipboard from 'expo-clipboard';
import { useToast } from "../../../src/components/Toast";
import { DeleteConfirmModal } from "../../../src/components/DeleteConfirmModal";
import { SearchField } from "../../../src/components/SearchField";
import { formatProductPriceRange, getVisibleProductPrices } from "../../../src/utils/product-pricing";
import { useDeleteProduct } from "../../../src/hooks/useInventory";
import { useFeatureAccess } from "../../../src/hooks/useFeatureAccess";

const OutLinkIcon = ({ color }: { color: string }) => (
  <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
    <Path d="M9.99805 2H13.9975V5.99947" stroke={color} strokeWidth="1.33316" strokeLinecap="round" strokeLinejoin="round"/>
    <Path d="M6.66602 9.33236L13.9984 2" stroke={color} strokeWidth="1.33316" strokeLinecap="round" strokeLinejoin="round"/>
    <Path d="M11.9987 8.66605V12.6655C11.9987 13.0191 11.8582 13.3582 11.6082 13.6082C11.3582 13.8582 11.0191 13.9987 10.6655 13.9987H3.33316C2.97958 13.9987 2.64049 13.8582 2.39047 13.6082C2.14046 13.3582 2 13.0191 2 12.6655V5.33316C2 4.97958 2.14046 4.64049 2.39047 4.39047C2.64049 4.14046 2.97958 4 3.33316 4H7.33263" stroke={color} strokeWidth="1.33316" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const ProductCard = ({
  item,
  preferredCurrency,
  onMorePress,
}: {
  item: ProductItem;
  preferredCurrency?: string | null;
  onMorePress: (event: any) => void;
}) => {
  const router = useRouter();
  const [isMediaLoading, setIsMediaLoading] = useState(true);
  const moreBtnRef = useRef<View>(null);
  const { prices: visiblePrices, remainingCount } = getVisibleProductPrices(
    item,
    preferredCurrency,
  );
  
  const leadVideo = item.media.find((media) =>
    media.mimeType.startsWith("video/"),
  );
  const leadImage =
    item.media.find((media) => !media.mimeType.startsWith("video/"))?.url ||
    item.imageUrls[0];

  const handleMorePress = () => {
    if (moreBtnRef.current) {
        moreBtnRef.current.measure((x, y, width, height, pageX, pageY) => {
            onMorePress({ pageX, pageY, height });
        });
    }
  };

  return (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => router.push(`/shop/product/${item.id}`)}
    >
      <View style={styles.productImgPlaceholder}>
        {isMediaLoading && (leadVideo || leadImage) && (
          <MediaSkeleton width={60} height={60} borderRadius={12} />
        )}
        {leadVideo ? (
          <View style={styles.videoCard}>
            <View style={styles.videoPill}>
              <Ionicons name="videocam" size={12} color={Colors.white} />
              <Text style={styles.videoPillText}>Video</Text>
            </View>
            <View style={styles.videoCenter}>
              <View style={styles.videoPlayButton}>
                <Ionicons name="play" size={18} color={Colors.white} />
              </View>
            </View>
          </View>
        ) : leadImage ? (
          <Image 
            source={{ uri: leadImage }} 
            style={styles.productImage} 
            onLoad={() => setIsMediaLoading(false)}
          />
        ) : (
          <Ionicons
            name="image-outline"
            size={24}
            color={Colors.textSecondary}
          />
        )}
      </View>
      <View style={styles.productInfo}>
        <View style={styles.productHeader}>
          <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
          <View
            style={[
              styles.liveBadge, 
              !item.isActive ? styles.draftBadge : styles.liveBadgeStyle
            ]}
          >
            <Text
              style={[
                styles.liveText, 
                !item.isActive ? styles.draftTextStyle : styles.liveTextStyle
              ]}
            >
              {item.isActive ? 'Live' : 'Draft'}
            </Text>
          </View>
        </View>
        <View style={styles.productPriceGroup}>
          {visiblePrices.map((price, index) => (
            <Text
              key={`${item.id}-${price.currency}`}
              style={index === 0 ? styles.productPrimaryPrice : styles.productSecondaryPrice}
            >
              {getCurrencySymbol(price.currency)} {formatProductPriceRange(price)}
            </Text>
          ))}
          {remainingCount > 0 ? (
            <Text style={styles.moreCurrenciesText}>
              Also in {remainingCount} more currenc{remainingCount === 1 ? "y" : "ies"}
            </Text>
          ) : null}
        </View>
      </View>
      <TouchableOpacity 
        ref={moreBtnRef}
        style={styles.moreBtn}
        onPress={handleMorePress}
      >
        <Ionicons
          name="ellipsis-vertical"
          size={20}
          color={Colors.textSecondary}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

export default function MyShopScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const {
    canManageBusiness,
    canCreateProducts,
    canEditProducts,
    canDeleteProducts,
  } = useFeatureAccess();
  const [activeTab, setActiveTab] = useState("Live Products");
  const [isMenuVisible, setMenuVisible] = useState(false);
  const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);
  const [menuType, setMenuType] = useState<"shop" | "product">("shop");
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [isCurrencyModalVisible, setCurrencyModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 24 });
  const shopMenuRef = useRef<any>(null);
  const fabScale = useRef(new Animated.Value(1)).current;

  const { currentCurrency, setCurrency } = useCurrencyStore();
  const { data: businessData } = useBusiness();
  const {
    data: productsData,
    isLoading,
    refetch,
    isRefetching,
  } = useProducts() as {
    data?: { products?: ProductItem[] };
    isLoading: boolean;
    refetch: () => Promise<unknown>;
    isRefetching: boolean;
  };
  const deleteProduct = useDeleteProduct();

  const handleShareShop = async () => {
    if (!businessData?.id) return;
    try {
      const shopUrl = `https://tool.cuttoshape.com/public/shop/${businessData.id}?currency=${currentCurrency}`;
      await Clipboard.setStringAsync(shopUrl);
      showToast({ message: "Shop link copied to clipboard!", type: "success" });
      await Share.share({
        message: `Check out our public store!\n\n${shopUrl}`,
        url: shopUrl,
      });
    } catch (e) {
      console.error("Share failed:", e);
    }
  };

  const handleShareProduct = async (product: ProductItem) => {
    try {
      const { prices: visiblePrices } = getVisibleProductPrices(
        product,
        currentCurrency,
        1,
      );
      const shareCurrency = visiblePrices[0]?.currency || 'NGN';
      const productUrl = `https://tool.cuttoshape.com/public/product/${product.id}?currency=${shareCurrency}`;
      await Clipboard.setStringAsync(productUrl);
      showToast({ message: "Product link copied to clipboard!", type: "success" });
      await Share.share({
        message: `Check out ${product.name} on our shop!\n\n${productUrl}`,
        url: productUrl,
      });
    } catch (e) {
      console.error("Share failed:", e);
    }
  };

  const allProducts = productsData?.products || [];
  const filteredProducts = allProducts.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const liveProducts = filteredProducts.filter((product) => product.isActive);
  const drafts = filteredProducts.filter((product) => !product.isActive);

  const isEmpty =
    activeTab === "Live Products"
      ? liveProducts.length === 0
      : drafts.length === 0;
  const showCenteredCreateCta = isEmpty && !isLoading;
  
  const animateFab = (toValue: number) => {
    Animated.timing(fabScale, {
      toValue,
      duration: 160,
      useNativeDriver: true,
    }).start();
  };

  const handleShopMenuPress = () => {
    if (shopMenuRef.current) {
        shopMenuRef.current.measure((x, y, width, height, pageX, pageY) => {
            setMenuType("shop");
            setSelectedProduct(null);
            setMenuPosition({ top: pageY + height, right: 24 });
            setMenuVisible(true);
        });
    }
  };

  const handleDeleteProduct = () => {
    if (!selectedProduct) {
      return;
    }

    deleteProduct.mutate(selectedProduct.id, {
      onSuccess: () => {
        setDeleteModalVisible(false);
        setSelectedProduct(null);
        showToast({ message: "Product deleted successfully", type: "success" });
      },
      onError: () => {
        showToast({ message: "Failed to delete product", type: "error" });
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Shop</Text>
          <Text style={styles.subtitle}>{businessData?.name || 'Your business'}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <CurrencyToggler onPress={() => setCurrencyModalVisible(true)} />
          <TouchableOpacity
            ref={shopMenuRef}
            style={styles.menuBtn}
            onPress={handleShopMenuPress}
          >
            <Ionicons name="ellipsis-vertical" size={24} color={Colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {!showCenteredCreateCta && canCreateProducts ? (
        <FAB onPress={() => router.push("/shop/add-product")} />
      ) : null}

      <TouchableOpacity style={styles.shopLinkContainer} onPress={handleShareShop}>
        <OutLinkIcon color={Colors.primary} />
        <Text style={styles.shopLink}>
          tool.cuttoshape.com/public/shop/{businessData?.id?.slice(0, 8)}...
        </Text>
      </TouchableOpacity>

      <View style={styles.content}>
        <SearchField
          containerStyle={styles.searchContainer}
          placeholder="Search products"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        <View style={styles.tabRow}>
          {["Live Products", "Drafts"].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab && styles.tabTextActive,
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {isEmpty && !isLoading ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="shirt-outline" size={64} color="#D1D5DB" />
            </View>
            <Text style={styles.emptyTitle}>
              Your shop is fast now, add your designs
            </Text>
            <Text style={styles.emptySubtitle}>
              A visual first platform to exhibit your designs, something our
              clients love.
            </Text>
            {canCreateProducts ? (
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => router.push("/shop/add-product")}
              >
                <Text style={styles.addBtnText}>+ Add Product</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <FlatList
              data={
                isLoading
                  ? []
                  : activeTab === "Live Products"
                    ? liveProducts
                    : drafts
              }
              renderItem={({ item }) => (
                <ProductCard 
                  item={item} 
                  preferredCurrency={currentCurrency}
                  onMorePress={(pos) => {
                    setMenuType("product");
                    setSelectedProduct(item);
                    setMenuPosition({ top: pos.pageY + pos.height, right: 24 });
                    setMenuVisible(true);
                  }} 
                />
              )}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl
                  refreshing={isRefetching}
                  onRefresh={refetch}
                  tintColor={Colors.primary}
                />
              }
              ListEmptyComponent={<View />}
            />
          </View>
        )}
        <MenuModal
          visible={isMenuVisible}
          type={menuType}
          canManageBusiness={canManageBusiness}
          canEditProducts={canEditProducts}
          canDeleteProducts={canDeleteProducts}
          position={menuPosition}
          onClose={() => setMenuVisible(false)}
          onAction={(action) => {
            setMenuVisible(false);
            if (menuType === "shop") {
              if (action === "share") handleShareShop();
              if (action === "edit") router.push("/shop/edit");
            } else if (selectedProduct) {
              if (action === "share") handleShareProduct(selectedProduct);
              if (action === "edit") router.push(`/shop/product/edit/${selectedProduct.id}`);
              if (action === "delete") setDeleteModalVisible(true);
            }
          }}
        />
        <DeleteConfirmModal
          visible={isDeleteModalVisible}
          onClose={() => setDeleteModalVisible(false)}
          title="Delete Product"
          message={`Are you sure you want to delete ${selectedProduct?.name}? This action cannot be undone.`}
          onConfirm={handleDeleteProduct}
          isDeleting={deleteProduct.isPending}
        />
        <CurrencySelector
            visible={isCurrencyModalVisible}
            onClose={() => setCurrencyModalVisible(false)}
            currentCurrency={currentCurrency}
            onSelect={(val) => setCurrency(val)}
        />
      </View>
    </SafeAreaView>
  );
}

function MenuModal({
  visible,
  type,
  canManageBusiness,
  canEditProducts,
  canDeleteProducts,
  position,
  onClose,
  onAction,
}: {
  visible: boolean;
  type: "shop" | "product";
  canManageBusiness: boolean;
  canEditProducts: boolean;
  canDeleteProducts: boolean;
  position: { top: number; right: number };
  onClose: () => void;
  onAction: (action: string) => void;
}) {
  return (
    <Modal visible={visible} transparent={true} animationType="fade">
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <View style={[styles.menuBox, { top: position.top, right: position.right }]}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => onAction("share")}
            >
              <Ionicons name="share-outline" size={20} color={Colors.text} />
              <Text style={styles.menuText}>{type === "shop" ? "Share Shop" : "Share product"}</Text>
            </TouchableOpacity>
            {(type === "shop" ? canManageBusiness : canEditProducts) ? (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => onAction("edit")}
              >
                <Ionicons name="create-outline" size={20} color={Colors.text} />
                <Text style={styles.menuText}>{type === "shop" ? "Edit Shop Info" : "Edit product"}</Text>
              </TouchableOpacity>
            ) : null}
            {type === "product" && canDeleteProducts ? (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => onAction("delete")}
              >
                <Ionicons
                  name="trash-outline"
                  size={20}
                  color="#EF4444"
                />
                <Text style={[styles.menuText, { color: "#EF4444" }]}>Delete product</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1C1917',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#78716C',
  },
  menuBtn: {
    padding: 8,
  },
  shopLinkContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 24,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    marginTop: 16,
  },
  shopLink: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: Typography.weights.medium,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
  },
  tabRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabActive: {
    backgroundColor: Colors.gold,
    borderColor: Colors.gold,
  },
  tabText: {
    fontSize: 12,
    fontWeight: Typography.weights.medium,
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.white,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
    textAlign: "center",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 32,
  },
  addBtn: {
    backgroundColor: Colors.primary,
    height: 52,
    width: '60%',
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
  listContent: {
    gap: 16,
    paddingBottom: 100,
  },
  productCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  productImgPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  productImage: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
  },
  videoCard: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
    backgroundColor: "#111827",
    overflow: "hidden",
  },
  videoPill: {
    position: "absolute",
    top: 8,
    left: 8,
    zIndex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  videoPillText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: Typography.weights.bold,
  },
  videoCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  videoPlayButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  productInfo: {
    flex: 1,
    marginLeft: 12,
  },
  productHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  productName: {
    fontSize: 14,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  liveBadge: {
    width: 36,
    height: 20,
    borderRadius: 1000,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveBadgeStyle: {
    backgroundColor: "#EDFDFB",
  },
  liveTextStyle: {
    fontSize: 10,
    color: "#14B8A6",
    fontWeight: '500',
  },
  draftBadge: {
    width: 41,
    height: 20,
    borderRadius: 1000,
    backgroundColor: "#F5F5F4",
    alignItems: 'center',
    justifyContent: 'center',
  },
  draftTextStyle: {
    fontSize: 10,
    color: "#78716C",
    fontWeight: '500',
  },
  liveText: {
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  productPrimaryPrice: {
    fontSize: 15,
    fontWeight: Typography.weights.bold,
    color: Colors.text,
  },
  productSecondaryPrice: {
    fontSize: 12,
    fontWeight: Typography.weights.medium,
    color: Colors.textSecondary,
  },
  productPriceGroup: {
    gap: 4,
    marginTop: 4,
  },
  moreCurrenciesText: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  moreBtn: {
    padding: 8,
  },
  fabButton: {
    width: "100%",
    height: "100%",
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  menuBox: {
    position: "absolute",
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 8,
    width: 180,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 8,
  },
  menuText: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: Typography.weights.medium,
  },
});
