import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Image, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../../../../src/theme/colors';
import { Typography } from '../../../../src/theme/typography';
import { AppHeader } from '../../../../src/components/AppHeader';
import { PrimaryButton } from '../../../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useProduct, useUpdateProduct, useDeleteProduct, useDeleteProductImage } from '../../../../src/hooks/useInventory';
import { useBusiness } from '../../../../src/hooks/useBusiness';
import { ProductItem, ProductUploadMediaInput } from '../../../../src/types/domain.types';
import { buildProductPayload, getProductDraftFromItem, getProductFormError } from '../../../../src/utils/product-form';
import { useToast } from '../../../../src/components/Toast';
import axios from 'axios';
import {
    MAX_PRODUCT_IMAGE_COUNT_WITH_VIDEO,
    MAX_PRODUCT_MEDIA_COUNT,
    MAX_PRODUCT_VIDEO_COUNT,
    pickProductImages,
    uploadProductAssets,
    getProductMediaValidationError,
} from '../../../../src/utils/product-media';
import { goBackWithFallback } from '../../../../src/utils/flow-navigation';
import { SkeletonForm } from '../../../../src/components/Skeleton';
import { AccessRestrictedState } from '../../../../src/components/AccessRestrictedState';
import { useFeatureAccess } from '../../../../src/hooks/useFeatureAccess';

export default function EditProductScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { showToast } = useToast();
    const {
        user,
        permissionsLoading,
        isBusinessOwner,
        canEditProducts,
    } = useFeatureAccess();

    const { data: productData, isLoading } = useProduct(id as string, canEditProducts);
    const { data: business } = useBusiness();
    const updateProduct = useUpdateProduct();
    const deleteProduct = useDeleteProduct();
    const deleteProductImage = useDeleteProductImage();

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
    const [selectedColors, setSelectedColors] = useState<string[]>([]);
    const [selectedDesigns, setSelectedDesigns] = useState<string[]>([]);
    const [status, setStatus] = useState('Draft');
    const [productType, setProductType] = useState<'Ready-to-wear' | 'Custom design'>('Ready-to-wear');
    const [fabric, setFabric] = useState('');
    const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);
    const [newImages, setNewImages] = useState<Array<{ uri: string; fileName: string; mimeType: string }>>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [priceValues, setPriceValues] = useState<Record<string, string>>({});
    const [colorInput, setColorInput] = useState('');
    const [designInput, setDesignInput] = useState('');
    const [fabricInput, setFabricInput] = useState('');

    const productCurrencies = React.useMemo(() => {
        if (!business) {
            return ['NGN'];
        }

        return Array.from(
            new Set([business.mainCurrency, ...(business.otherCurrencies || [])].filter(Boolean)),
        );
    }, [business]);

    React.useEffect(() => {
        const product = productData as ProductItem | undefined;
        if (product) {
            const draft = getProductDraftFromItem(product);
            setName(draft.name);
            setDescription(draft.description);
            setSelectedSizes(draft.sizes);
            setSelectedColors(draft.colors);
            setSelectedDesigns(draft.designs);
            setStatus(draft.status);
            setProductType(draft.productType as 'Ready-to-wear' | 'Custom design');
            setFabric(draft.fabric || '');
            setPriceValues(
                draft.prices.reduce<Record<string, string>>((acc, price) => {
                    acc[price.currency] = price.amount;
                    return acc;
                }, {}),
            );
            setNewImages([]);
        }
    }, [productData]);

    React.useEffect(() => {
        setPriceValues((current) => {
            const nextValues: Record<string, string> = {};

            productCurrencies.forEach((currency) => {
                nextValues[currency] = current[currency] || '';
            });

            return nextValues;
        });
    }, [productCurrencies]);

    const product = productData as ProductItem | undefined;
    const totalMediaCount = (product?.media.length || 0) + newImages.length;

    if (user && permissionsLoading && !isBusinessOwner) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Edit Product" onBack={() => goBackWithFallback(router, '/(tabs)/shop')} />
                <SkeletonForm fields={6} />
            </SafeAreaView>
        );
    }

    if (user && !canEditProducts) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Edit Product" onBack={() => goBackWithFallback(router, '/(tabs)/shop')} />
                <AccessRestrictedState
                    title="Product editing"
                    message="Updating products is available when your role includes product edit access."
                    icon="create-outline"
                    actionLabel="Back to Shop"
                    onActionPress={() => goBackWithFallback(router, '/(tabs)/shop')}
                />
            </SafeAreaView>
        );
    }

    const handlePickImages = async () => {
        try {
            const assets = await pickProductImages(totalMediaCount);
            if (assets.length === 0) {
                return;
            }

            const validationError = getProductMediaValidationError(
                [
                    ...(product?.media.map((item) => item.mimeType) || []),
                    ...newImages.map((item) => item.mimeType),
                ],
                assets,
            );

            if (validationError) {
                showToast({
                    message: validationError,
                    type: 'error',
                });
                return;
            }

            setNewImages((current) => [
                ...current,
                ...assets.map((asset) => ({
                    uri: asset.uri,
                    fileName: asset.fileName || `product-${Date.now()}.${asset.mimeType?.startsWith('video/') ? 'mp4' : 'jpg'}`,
                    mimeType: asset.mimeType || 'image/jpeg',
                })),
            ]);
        } catch {
            showToast({
                message: 'Failed to pick product media.',
                type: 'error',
            });
        }
    };

    const handleRemovePendingImage = (uri: string) => {
        setNewImages((current) => current.filter((image) => image.uri !== uri));
    };

    const handleDeleteExistingImage = async (imageId?: string) => {
        if (!imageId) {
            return;
        }

        try {
            await deleteProductImage.mutateAsync({ id: id as string, imageId });
            showToast({
                message: 'Image removed successfully.',
                type: 'success',
            });
        } catch (error) {
            const message =
                axios.isAxiosError(error) && error.response?.data?.message
                    ? error.response.data.message
                    : 'Failed to remove image.';
            showToast({
                message,
                type: 'error',
            });
        }
    };

    const handleAddColor = () => {
        const normalizedColor = colorInput.trim();
        if (!normalizedColor) {
            showToast({ message: 'Enter a color before adding it.', type: 'error' });
            return;
        }
        if (selectedColors.some((color) => color.toLowerCase() === normalizedColor.toLowerCase())) {
            showToast({ message: 'That color has already been added.', type: 'error' });
            return;
        }
        setSelectedColors([...selectedColors, normalizedColor]);
        setColorInput('');
    };

    const handleRemoveColor = (colorToRemove: string) => {
        setSelectedColors(selectedColors.filter((color) => color !== colorToRemove));
    };

    const handleAddDesign = () => {
        const normalizedDesign = designInput.trim();
        if (!normalizedDesign) {
            showToast({ message: 'Enter a design before adding it.', type: 'error' });
            return;
        }
        if (selectedDesigns.some((design) => design.toLowerCase() === normalizedDesign.toLowerCase())) {
            showToast({ message: 'That design has already been added.', type: 'error' });
            return;
        }
        setSelectedDesigns([...selectedDesigns, normalizedDesign]);
        setDesignInput('');
    };

    const handleRemoveDesign = (designToRemove: string) => {
        setSelectedDesigns(selectedDesigns.filter((design) => design !== designToRemove));
    };

    const handleApplyFabric = () => {
        const normalizedFabric = fabricInput.trim();
        if (!normalizedFabric) {
            showToast({ message: 'Enter a fabric type before adding it.', type: 'error' });
            return;
        }
        setFabric(normalizedFabric);
        setFabricInput('');
    };

    const handleRemoveFabric = () => {
        setFabric('');
        setFabricInput('');
    };

    const handleSave = async () => {
        if (isSubmitting) {
            return;
        }

        const validationError = getProductFormError(2, {
            name,
            description,
            prices: productCurrencies.map((currency) => ({
                currency,
                amount: priceValues[currency] || '',
            })),
            productType: productType,
            sizes: selectedSizes,
            colors: selectedColors,
            designs: selectedDesigns,
            fabric: productType === 'Custom design' ? fabric : '',
            status: status as 'Live' | 'Draft',
        });

        if (validationError) {
            showToast({
                message: validationError,
                type: 'error',
            });
            return;
        }

        setIsSubmitting(true);
        try {
            let preUploadedMedia: ProductUploadMediaInput[] = [];

            if (newImages.length > 0) {
                preUploadedMedia = await uploadProductAssets(newImages);
            }

            await updateProduct.mutateAsync({
                id: id as string,
                data: {
                    ...buildProductPayload({
                        name,
                        description,
                        prices: productCurrencies.map((currency) => ({
                            currency,
                            amount: priceValues[currency] || '',
                        })),
                        productType: productType,
                        sizes: selectedSizes,
                        colors: selectedColors,
                        designs: selectedDesigns,
                        fabric: productType === 'Custom design' ? fabric : '',
                        status: status as 'Live' | 'Draft',
                    }),
                    preUploadedMedia,
                },
            });
            showToast({
                message: 'Product updated successfully.',
                type: 'success',
            });
            goBackWithFallback(router, `/shop/product/${id}`);
        } catch (error) {
            const message =
                axios.isAxiosError(error) && error.response?.data?.message
                    ? error.response.data.message
                    : 'Failed to update product.';
            showToast({
                message,
                type: 'error',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async () => {
        try {
            await deleteProduct.mutateAsync(id as string);
            setDeleteModalVisible(false);
            showToast({
                message: 'Product deleted successfully.',
                type: 'success',
            });
            goBackWithFallback(router, '/(tabs)/shop');
        } catch (error) {
            const message =
                axios.isAxiosError(error) && error.response?.data?.message
                    ? error.response.data.message
                    : 'Failed to delete product.';
            showToast({
                message,
                type: 'error',
            });
        }
    };

    if (isLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Edit Product" />
                <SkeletonForm fields={8} />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Edit Product" />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.content}>
                    <Text style={styles.label}>Product Media</Text>
                    <View style={styles.imageRow}>
                        {product?.media.map((media) => (
                            <View key={media.id || media.url} style={styles.thumbnailWrap}>
                                {media.mimeType.startsWith('video/') ? (
                                    <View style={[styles.thumbnail, styles.videoThumbnail]}>
                                        <Ionicons name="videocam" size={24} color={Colors.white} />
                                        <Text style={styles.videoThumbnailText}>Video</Text>
                                    </View>
                                ) : (
                                    <Image source={{ uri: media.url }} style={styles.thumbnail} />
                                )}
                                <TouchableOpacity
                                    style={styles.thumbRemove}
                                    onPress={() => void handleDeleteExistingImage(media.id)}
                                >
                                    <Ionicons name="close" size={14} color={Colors.white} />
                                </TouchableOpacity>
                            </View>
                        ))}
                        {newImages.map((image) => (
                            <View key={image.uri} style={styles.thumbnailWrap}>
                                {image.mimeType.startsWith('video/') ? (
                                    <View style={[styles.thumbnail, styles.videoThumbnail]}>
                                        <Ionicons name="videocam" size={24} color={Colors.white} />
                                        <Text style={styles.videoThumbnailText}>Video</Text>
                                    </View>
                                ) : (
                                    <Image source={{ uri: image.uri }} style={styles.thumbnail} />
                                )}
                                <TouchableOpacity
                                    style={styles.thumbRemove}
                                    onPress={() => handleRemovePendingImage(image.uri)}
                                >
                                    <Ionicons name="close" size={14} color={Colors.white} />
                                </TouchableOpacity>
                            </View>
                        ))}
                        <TouchableOpacity style={styles.uploadMini} onPress={() => void handlePickImages()}>
                            <Ionicons name="add" size={24} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    </View>
                    <Text style={styles.mediaHint}>
                        Upload up to {MAX_PRODUCT_MEDIA_COUNT} photos, or {MAX_PRODUCT_IMAGE_COUNT_WITH_VIDEO} photos plus {MAX_PRODUCT_VIDEO_COUNT} video. Video must be 30 MB max and 30 seconds max.
                    </Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Product Name</Text>
                        <TextInput
                            style={styles.input}
                            value={name}
                            onChangeText={setName}
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Description</Text>
                        <TextInput
                            style={[styles.input, { height: 100, paddingTop: 12 }]}
                            value={description}
                            onChangeText={setDescription}
                            multiline
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Product Type</Text>
                        <TouchableOpacity
                            style={[styles.typeBtn, productType === 'Ready-to-wear' && styles.typeBtnActive]}
                            onPress={() => setProductType('Ready-to-wear')}
                        >
                            <View style={[styles.radio, productType === 'Ready-to-wear' && styles.radioActive]}>
                                {productType === 'Ready-to-wear' && <View style={styles.radioInner} />}
                            </View>
                            <Text style={styles.typeText}>Ready-to-wear</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.typeBtn, productType === 'Custom design' && styles.typeBtnActive]}
                            onPress={() => setProductType('Custom design')}
                        >
                            <View style={[styles.radio, productType === 'Custom design' && styles.radioActive]}>
                                {productType === 'Custom design' && <View style={styles.radioInner} />}
                            </View>
                            <Text style={styles.typeText}>Custom design</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Available Colors</Text>
                        <View style={styles.addRow}>
                            <TextInput
                                style={[styles.input, styles.addItemInput]}
                                placeholder="e.g. Navy Blue"
                                value={colorInput}
                                onChangeText={setColorInput}
                            />
                            <TouchableOpacity style={styles.addItemBtn} onPress={handleAddColor}>
                                <Text style={styles.addItemBtnText}>Add</Text>
                            </TouchableOpacity>
                        </View>
                        <View style={styles.colorRow}>
                            {selectedColors.map((color, index) => (
                                <View key={`${color}-${index}`} style={styles.colorBadge}>
                                    <Text style={styles.colorBadgeText}>{color}</Text>
                                    <TouchableOpacity onPress={() => handleRemoveColor(color)}>
                                        <Ionicons name="close" size={14} color={Colors.text} />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Available Designs</Text>
                        <View style={styles.addRow}>
                            <TextInput
                                style={[styles.input, styles.addItemInput]}
                                placeholder="e.g. Pleated"
                                value={designInput}
                                onChangeText={setDesignInput}
                            />
                            <TouchableOpacity style={styles.addItemBtn} onPress={handleAddDesign}>
                                <Text style={styles.addItemBtnText}>Add</Text>
                            </TouchableOpacity>
                        </View>
                        <View style={styles.colorRow}>
                            {selectedDesigns.map((design, index) => (
                                <View key={`${design}-${index}`} style={styles.colorBadge}>
                                    <Text style={styles.colorBadgeText}>{design}</Text>
                                    <TouchableOpacity onPress={() => handleRemoveDesign(design)}>
                                        <Ionicons name="close" size={14} color={Colors.text} />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
                    </View>

                    {productType === 'Custom design' && (
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Fabric Type</Text>
                            <View style={styles.addRow}>
                                <TextInput
                                    style={[styles.input, styles.addItemInput]}
                                    placeholder="e.g. Lace"
                                    value={fabricInput}
                                    onChangeText={setFabricInput}
                                />
                                <TouchableOpacity style={styles.addItemBtn} onPress={handleApplyFabric}>
                                    <Text style={styles.addItemBtnText}>{fabric ? 'Update' : 'Add'}</Text>
                                </TouchableOpacity>
                            </View>
                            {fabric ? (
                                <View style={styles.fabricItem}>
                                    <Text style={styles.fabricName}>{fabric}</Text>
                                    <TouchableOpacity onPress={handleRemoveFabric}>
                                        <Ionicons name="close" size={18} color={Colors.textSecondary} />
                                    </TouchableOpacity>
                                </View>
                            ) : null}
                        </View>
                    )}

                    {productType === 'Ready-to-wear' && (
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Available Sizes</Text>
                            <View style={styles.sizeRow}>
                                {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map(size => (
                                    <TouchableOpacity
                                        key={size}
                                        style={[styles.sizeBtn, selectedSizes.includes(size) && styles.sizeBtnActive]}
                                        onPress={() => setSelectedSizes(prev => prev.includes(size) ? prev.filter(s => s !== size) : [...prev, size])}
                                    >
                                        <Text style={[styles.sizeBtnText, selectedSizes.includes(size) && styles.sizeBtnTextActive]}>{size}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}

                    <View style={[styles.inputGroup, { marginTop: 24 }]}>
                        <Text style={styles.label}>Product Status</Text>
                        <View style={styles.statusPicker}>
                            <Text style={styles.statusVal}>{status}</Text>
                            <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                        </View>
                    </View>

                    <View style={styles.actions}>
                        <PrimaryButton
                            title={isSubmitting || updateProduct.isPending ? "Saving..." : "Save Changes"}
                            onPress={handleSave}
                            disabled={isSubmitting || updateProduct.isPending}
                        />
                        <TouchableOpacity
                            style={styles.deleteBtn}
                            onPress={() => setDeleteModalVisible(true)}
                        >
                            <Text style={styles.deleteBtnText}>Delete Product</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            <DeleteConfirmModal
                visible={isDeleteModalVisible}
                onClose={() => setDeleteModalVisible(false)}
                onDelete={handleDelete}
                isDeleting={deleteProduct.isPending}
            />
        </SafeAreaView>
    );
}

function DeleteConfirmModal({ visible, onClose, onDelete, isDeleting }: any) {
    return (
        <Modal visible={visible} transparent animationType="fade">
            <View style={styles.modalOverlay}>
                <View style={styles.deleteBox}>
                    <View style={styles.trashIcon}>
                        <Ionicons name="trash-outline" size={32} color={Colors.error} />
                    </View>
                    <Text style={styles.confirmTitle}>Are you sure you want to delete this product?</Text>
                    <View style={styles.modalActions}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                            <Text style={styles.cancelBtnText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={[styles.confirmDeleteBtn, isDeleting && { opacity: 0.5 }]} 
                            onPress={onDelete}
                            disabled={isDeleting}
                        >
                            <Text style={styles.confirmDeleteBtnText}>{isDeleting ? "Deleting..." : "Delete"}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    content: {
        padding: 24,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1C1917',
        marginBottom: 8,
    },
    imageRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 24,
    },
    thumbnailWrap: {
        width: 70,
        height: 70,
    },
    thumbnail: {
        width: 70,
        height: 70,
        borderRadius: 8,
    },
    videoThumbnail: {
        backgroundColor: '#111827',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
    },
    videoThumbnailText: {
        color: Colors.white,
        fontSize: 10,
        fontWeight: Typography.weights.medium,
    },
    thumbRemove: {
        position: 'absolute',
        top: 4,
        right: 4,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: 'rgba(0,0,0,0.55)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    uploadMini: {
        width: 70,
        height: 70,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.border,
        borderStyle: 'dashed',
        alignItems: 'center',
        justifyContent: 'center',
    },
    mediaHint: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 8,
        marginBottom: 24,
    },
    priceNote: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 12,
    },
    inputGroup: {
        marginBottom: 20,
    },
    input: {
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 14,
        color: Colors.text,
    },
    typeBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 12,
    },
    typeBtnActive: {
        borderColor: Colors.gold,
        backgroundColor: '#FEFCE8',
    },
    typeText: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    radio: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: Colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    radioActive: {
        borderColor: '#D97706',
    },
    radioInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#D97706',
    },
    priceRow: {
        flexDirection: 'row',
        gap: 12,
    },
    priceItem: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 12,
    },
    curr: {
        fontSize: 16,
        color: Colors.textSecondary,
        marginRight: 8,
    },
    priceVal: {
        flex: 1,
        fontSize: 16,
        color: Colors.text,
    },
    sizeRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 12,
    },
    colorRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    addRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 12,
    },
    addItemInput: {
        flex: 1,
    },
    addItemBtn: {
        height: 52,
        paddingHorizontal: 18,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.primary,
    },
    addItemBtnText: {
        color: Colors.white,
        fontSize: 14,
        fontWeight: Typography.weights.bold,
    },
    colorBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 20,
        backgroundColor: '#F3F4F6',
    },
    colorBadgeText: {
        fontSize: 12,
        color: Colors.text,
    },
    fabricItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: '#F3F4F6',
        marginTop: 12,
    },
    fabricName: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
    },
    sizeBtn: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    sizeBtnActive: {
        borderColor: Colors.gold,
        backgroundColor: '#FEFCE8',
    },
    sizeBtnText: {
        fontSize: 12,
        color: Colors.text,
    },
    sizeBtnTextActive: {
        color: Colors.gold,
        fontWeight: Typography.weights.bold,
    },
    statusPicker: {
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
    },
    statusVal: {
        fontSize: 14,
        color: Colors.text,
    },
    actions: {
        marginTop: 32,
        gap: 16,
        marginBottom: 40,
    },
    deleteBtn: {
        marginTop: 20,
        backgroundColor: Colors.white,
        height: 56,
        borderRadius: 100,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "#F1F5F9",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    deleteBtnText: {
        fontSize: 14,
        fontWeight: Typography.weights.semibold,
        color: "#FF0000",
    },
    // Delete Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    deleteBox: {
        backgroundColor: Colors.white,
        borderRadius: 24,
        padding: 32,
        alignItems: 'center',
        width: '100%',
    },
    trashIcon: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#FEF2F2',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    confirmTitle: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        textAlign: 'center',
        marginBottom: 32,
    },
    modalActions: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    cancelBtn: {
        flex: 1,
        height: 48,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelBtnText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
    },
    confirmDeleteBtn: {
        flex: 1,
        height: 48,
        borderRadius: 12,
        backgroundColor: Colors.error,
        alignItems: 'center',
        justifyContent: 'center',
    },
    confirmDeleteBtnText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.white,
    }
});
