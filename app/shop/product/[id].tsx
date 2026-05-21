import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Share, Modal, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../../../src/theme/colors';
import { Typography } from '../../../src/theme/typography';
import { AppHeader } from '../../../src/components/AppHeader';
import { Ionicons } from '@expo/vector-icons';
import { useProduct } from '../../../src/hooks/useInventory';
import { ProductItem } from '../../../src/types/domain.types';
import { getCurrencySymbol } from '../../../src/utils/currency';
import { MediaSkeleton } from '../../../src/components/MediaSkeleton';
import { SkeletonDetail } from '../../../src/components/Skeleton';
import { formatProductPriceRange, getVisibleProductPrices } from '../../../src/utils/product-pricing';
import { useCurrencyStore } from '../../../src/stores/currency.store';
import { dismissToWithFallback } from '../../../src/utils/flow-navigation';
import { useFeatureAccess } from '../../../src/hooks/useFeatureAccess';

export default function ProductDetailScreen() {
    const { width } = useWindowDimensions();
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { data: productData, isLoading } = useProduct(id as string);
    const { canEditProducts } = useFeatureAccess();
    const currentCurrency = useCurrencyStore((state) => state.currentCurrency);
    const [selectedSize, setSelectedSize] = useState<string | null>(null);
    const [isMediaLoading, setIsMediaLoading] = useState(true);
    const [visiblePriceCount, setVisiblePriceCount] = useState(5);

    const product = productData as ProductItem | undefined;
    const visiblePrices = product
        ? getVisibleProductPrices(product, currentCurrency, visiblePriceCount)
        : { prices: [], remainingCount: 0, totalCount: 0 };
    const primaryVisiblePrice = visiblePrices.prices[0];

    const handleShare = async () => {
        if (!product) return;
        try {
            await Share.share({
                message: `Check out ${product.name} on our shop!\n\nPrice: ${getCurrencySymbol(primaryVisiblePrice?.currency || "NGN")}${Number(primaryVisiblePrice?.lowPrice || 0).toLocaleString()}`,
            });
        } catch (e) {
            console.error(e);
        }
    };

    if (isLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Product Details" onBack={() => dismissToWithFallback(router, '/(tabs)/shop', '/(tabs)/shop')} />
                <SkeletonDetail sections={3} />
            </SafeAreaView>
        );
    }

    if (!product) {
        return (
            <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={styles.errorText}>Product not found</Text>
                <TouchableOpacity onPress={() => dismissToWithFallback(router, '/(tabs)/shop', '/(tabs)/shop')}>
                    <Text style={styles.backBtn}>Go Back</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    const leadVideo = product.media.find((media) =>
      media.mimeType.startsWith("video/"),
    );
    const leadImage =
      product.media.find((media) => !media.mimeType.startsWith("video/"))?.url ||
      product.imageUrls[0];

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader
                title="Product Details"
                onBack={() => dismissToWithFallback(router, '/(tabs)/shop', '/(tabs)/shop')}
                rightComponent={
                    <View style={styles.headerRight}>
                        <TouchableOpacity style={styles.iconBtn} onPress={handleShare}>
                            <Ionicons name="share-outline" size={22} color={Colors.text} />
                        </TouchableOpacity>
                        {canEditProducts ? (
                            <TouchableOpacity style={styles.iconBtn} onPress={() => router.push(`/shop/product/edit/${id}`)}>
                                <Ionicons name="create-outline" size={22} color={Colors.text} />
                            </TouchableOpacity>
                        ) : null}
                    </View>
                }
            />

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.mediaContainer}>
                    {isMediaLoading && (leadVideo || leadImage) && (
                        <MediaSkeleton width={width - 48} height={width - 48} borderRadius={24} />
                    )}
                    {leadVideo ? (
                        <View style={styles.videoHero}>
                            <View style={styles.videoPill}>
                                <Ionicons name="videocam" size={14} color={Colors.white} />
                                <Text style={styles.videoPillText}>Video Available</Text>
                            </View>
                            <View style={styles.videoPlayCenter}>
                                <View style={styles.videoPlayCircle}>
                                    <Ionicons name="play" size={32} color={Colors.white} />
                                </View>
                            </View>
                        </View>
                    ) : leadImage ? (
                        <Image 
                            source={{ uri: leadImage }} 
                            style={styles.heroImage} 
                            onLoad={() => setIsMediaLoading(false)}
                        />
                    ) : (
                        <View style={[styles.heroImage, styles.emptyImage]}>
                            <Ionicons name="image-outline" size={64} color={Colors.textSecondary} />
                        </View>
                    )}
                </View>

                <View style={styles.infoSection}>
                    <View style={styles.titleRow}>
                        <Text style={styles.productName}>{product.name}</Text>
                        <View style={[styles.badge, !product.isActive ? styles.draftBadge : styles.liveBadge]}>
                            <Text style={[styles.badgeText, !product.isActive ? styles.draftBadgeText : styles.liveBadgeText]}>
                                {product.isActive ? 'Live' : 'Draft'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.priceList}>
                        {visiblePrices.prices.map((price, index) => (
                            <Text
                                key={`${product.id}-${price.currency}`}
                                style={index === 0 ? styles.primaryPrice : styles.secondaryPrice}
                            >
                                {getCurrencySymbol(price.currency)} {formatProductPriceRange(price)}
                            </Text>
                        ))}
                    </View>

                    {visiblePrices.remainingCount > 0 ? (
                        <TouchableOpacity
                            style={styles.showMoreBtn}
                            onPress={() => setVisiblePriceCount((count) => count + 5)}
                        >
                            <Text style={styles.showMoreText}>
                                Show {Math.min(5, visiblePrices.remainingCount)} more price{visiblePrices.remainingCount === 1 ? '' : 's'}
                            </Text>
                        </TouchableOpacity>
                    ) : null}

                    <View style={styles.divider} />

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Product Description</Text>
                        <Text style={styles.description}>{product.description || 'No description provided.'}</Text>
                    </View>

                    {product.fabricTypes && product.fabricTypes.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Fabrics</Text>
                            <View style={styles.fabricList}>
                                {product.fabricTypes.map((fabric, index) => (
                                    <View key={`${fabric.name}-${fabric.currency || 'currency'}-${index}`} style={styles.fabricPill}>
                                        <Text style={styles.fabricName}>{fabric.name}</Text>
                                        <Text style={styles.fabricCost}>
                                            {getCurrencySymbol(fabric.currency || primaryVisiblePrice?.currency || 'NGN')} {Number(fabric.cost || 0).toLocaleString()}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}

                    {product.availableSizes && product.availableSizes.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Available Sizes</Text>
                            <View style={styles.sizeRow}>
                                {product.availableSizes.map((size) => (
                                    <TouchableOpacity
                                        key={size}
                                        style={[
                                            styles.sizeChip,
                                            selectedSize === size && styles.sizeChipActive
                                        ]}
                                        onPress={() => setSelectedSize(size)}
                                    >
                                        <Text style={[
                                            styles.sizeText,
                                            selectedSize === size && styles.sizeTextActive
                                        ]}>{size}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}


                    {product.availableDesigns && product.availableDesigns.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Available Designs</Text>
                            <View style={styles.designRow}>
                                {product.availableDesigns.map((design) => (
                                    <View key={design} style={styles.designPill}>
                                        <Text style={styles.designText}>{design}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}

                    {product.availableColors && product.availableColors.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Available Colors</Text>
                            <View style={styles.colorRow}>
                                {product.availableColors.map((color) => (
                                    <View key={color} style={styles.colorPill}>
                                        <Text style={styles.colorText}>{color}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    headerRight: {
        flexDirection: 'row',
        gap: 16,
    },
    iconBtn: {
        padding: 4,
    },
    content: {
        padding: 24,
    },
    mediaContainer: {
        width: '100%',
        aspectRatio: 1,
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: '#F3F4F6',
        marginBottom: 24,
    },
    heroImage: {
        width: '100%',
        height: '100%',
    },
    emptyImage: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    videoHero: {
        width: '100%',
        height: '100%',
        backgroundColor: '#111827',
    },
    videoPill: {
        position: 'absolute',
        top: 16,
        left: 16,
        zIndex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255,255,255,0.15)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    videoPillText: {
        color: Colors.white,
        fontSize: 12,
        fontWeight: Typography.weights.bold,
    },
    videoPlayCenter: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    videoPlayCircle: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    infoSection: {
        gap: 16,
    },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    productName: {
        flex: 1,
        fontSize: 24,
        fontWeight: '600',
        color: '#1C1917',
        marginRight: 12,
    },
    badge: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 1000,
        alignItems: 'center',
        justifyContent: 'center',
    },
    liveBadge: {
        backgroundColor: '#EDFDFB',
    },
    draftBadge: {
        backgroundColor: '#F5F5F4',
    },
    badgeText: {
        fontSize: 10,
        fontWeight: '500',
    },
    liveBadgeText: {
        color: '#14B8A6',
    },
    draftBadgeText: {
        color: '#78716C',
    },
    primaryPrice: {
        fontSize: 22,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    secondaryPrice: {
        fontSize: 15,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
    },
    priceList: {
        gap: 6,
    },
    showMoreBtn: {
        alignSelf: 'flex-start',
        paddingVertical: 2,
    },
    showMoreText: {
        fontSize: 13,
        color: Colors.textSecondary,
        fontWeight: Typography.weights.medium,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: 4,
    },
    section: {
        gap: 12,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1C1917',
    },
    description: {
        fontSize: 14,
        lineHeight: 22,
        color: Colors.textSecondary,
    },
    sizeRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    sizeChip: {
        width: 52,
        height: 52,
        borderRadius: 26,
        borderWidth: 1,
        borderColor: Colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.white,
    },
    sizeChipActive: {
        borderColor: Colors.primary,
        backgroundColor: '#FFFBEB',
    },
    sizeText: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: Typography.weights.bold,
    },
    sizeTextActive: {
        color: Colors.primary,
    },
    colorRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    colorPill: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    colorText: {
        fontSize: 14,
        color: Colors.text,
    },
    designRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    designPill: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    designText: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: Typography.weights.medium,
    },
    fabricList: {
        gap: 10,
    },
    fabricPill: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 18,
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    fabricName: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: Typography.weights.bold,
    },
    fabricCost: {
        fontSize: 13,
        color: Colors.textSecondary,
        fontWeight: Typography.weights.medium,
    },
    errorText: {
        fontSize: 16,
        color: Colors.error,
        marginBottom: 16,
    },
    backBtn: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: Typography.weights.bold,
    }
});
