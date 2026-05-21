import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useProductStore } from '../../src/stores/product.store';
import { useCreateProduct } from '../../src/hooks/useInventory';
import { useBusiness } from '../../src/hooks/useBusiness';
import { useToast } from '../../src/components/Toast';
import { useSubscription } from '../../src/hooks/useSubscription';
import axios from 'axios';
import { buildProductPayload, getProductFormError } from '../../src/utils/product-form';
import {
    MAX_PRODUCT_IMAGE_COUNT_WITH_VIDEO,
    MAX_PRODUCT_MEDIA_COUNT,
    MAX_PRODUCT_VIDEO_COUNT,
    pickProductImages,
    uploadProductAssets,
    getProductMediaValidationError,
} from '../../src/utils/product-media';
import { goBackWithFallback } from '../../src/utils/flow-navigation';
import { ProductUploadMediaInput } from '../../src/types/domain.types';
import { formatNumericInput } from '../../src/utils/number-input';
import { AccessRestrictedState } from '../../src/components/AccessRestrictedState';
import { useFeatureAccess } from '../../src/hooks/useFeatureAccess';

export default function AddProductScreen() {
    const router = useRouter();
    const {
        user,
        permissionsLoading,
        isBusinessOwner,
        canCreateProducts,
    } = useFeatureAccess();
    const [step, setStep] = useState(1);
    const { showToast } = useToast();
    const [selectedImages, setSelectedImages] = useState<Array<{ uri: string; fileName: string; mimeType: string }>>([]);
    const [isUploadingMedia, setIsUploadingMedia] = useState(false);
    const [colorInput, setColorInput] = useState('');
    const [designInput, setDesignInput] = useState('');
    const [fabricInput, setFabricInput] = useState('');
    const [priceValues, setPriceValues] = useState<Record<string, string>>({});
    
    const store = useProductStore();
    const createProduct = useCreateProduct();
    const { data: business } = useBusiness();
    const { checkGate, setPricingModalOpen } = useSubscription();
    const productCurrencies = React.useMemo(() => {
        if (!business) {
            return ['NGN'];
        }

        return Array.from(
            new Set([business.mainCurrency, ...(business.otherCurrencies || [])].filter(Boolean)),
        );
    }, [business]);

    React.useEffect(() => {
        productCurrencies.forEach((currency) => {
            setPriceValues((current) => ({
                ...current,
                [currency]: current[currency] || '',
            }));
        });
    }, [productCurrencies]);

    React.useEffect(() => {
        return () => {
            store.reset();
        };
    }, []);

    if (user && permissionsLoading && !isBusinessOwner) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Add Product" onBack={() => goBackWithFallback(router, '/(tabs)/shop')} />
                <View style={styles.loadingContainer}>
                    <Ionicons name="images-outline" size={32} color={Colors.textSecondary} />
                </View>
            </SafeAreaView>
        );
    }

    if (user && !canCreateProducts) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Add Product" onBack={() => goBackWithFallback(router, '/(tabs)/shop')} />
                <AccessRestrictedState
                    title="Product publishing"
                    message="Adding new products is available when your role includes product create access."
                    icon="add-circle-outline"
                    actionLabel="Back to Shop"
                    onActionPress={() => goBackWithFallback(router, '/(tabs)/shop')}
                />
            </SafeAreaView>
        );
    }

    const handleAddColor = () => {
        const normalizedColor = colorInput.trim();

        if (!normalizedColor) {
            showToast({
                message: 'Enter a color before adding it.',
                type: 'error',
            });
            return;
        }

        if (store.colors.some((color) => color.toLowerCase() === normalizedColor.toLowerCase())) {
            showToast({
                message: 'That color has already been added.',
                type: 'error',
            });
            return;
        }

        store.updateField('colors', [...store.colors, normalizedColor]);
        setColorInput('');
    };

    const handleRemoveColor = (colorToRemove: string) => {
        store.updateField('colors', store.colors.filter((color) => color !== colorToRemove));
    };

    const handleAddDesign = () => {
        const normalizedDesign = designInput.trim();

        if (!normalizedDesign) {
            showToast({
                message: 'Enter a design before adding it.',
                type: 'error',
            });
            return;
        }

        if (store.designs.some((design) => design.toLowerCase() === normalizedDesign.toLowerCase())) {
            showToast({
                message: 'That design has already been added.',
                type: 'error',
            });
            return;
        }

        store.updateField('designs', [...store.designs, normalizedDesign]);
        setDesignInput('');
    };

    const handleRemoveDesign = (designToRemove: string) => {
        store.updateField('designs', store.designs.filter((design) => design !== designToRemove));
    };

    const handleApplyFabric = () => {
        const normalizedFabric = fabricInput.trim();

        if (!normalizedFabric) {
            showToast({
                message: 'Enter a fabric type before adding it.',
                type: 'error',
            });
            return;
        }

        store.updateField('fabric', normalizedFabric);
        setFabricInput('');
    };

    const handleRemoveFabric = () => {
        store.updateField('fabric', '');
        setFabricInput('');
    };

    const handlePickImages = async () => {
        try {
            const assets = await pickProductImages(selectedImages.length);
            if (assets.length === 0) {
                return;
            }

            const validationError = getProductMediaValidationError(
                selectedImages.map((item) => item.mimeType),
                assets,
            );

            if (validationError) {
                showToast({
                    message: validationError,
                    type: 'error',
                });
                return;
            }

            const pickedVideo = assets.some((asset) =>
                asset.mimeType?.startsWith('video/'),
            );

            if (pickedVideo && !checkGate('canUploadVideo')) {
                setPricingModalOpen(
                    true,
                    'Video uploads are available on Growth and Professional plans.',
                );
                return;
            }

            setSelectedImages((current) => [
                ...current,
                ...assets.map((asset) => ({
                    uri: asset.uri,
                    fileName: asset.fileName || `product-${Date.now()}.${asset.mimeType?.startsWith('video/') ? 'mp4' : 'jpg'}`,
                    mimeType: asset.mimeType || 'image/jpeg',
                })),
            ]);
        } catch (error) {
            showToast({
                message: 'Failed to pick product media.',
                type: 'error',
            });
        }
    };

    const handleRemoveImage = (uri: string) => {
        setSelectedImages((current) => current.filter((image) => image.uri !== uri));
    };

    const handleContinue = async () => {
        if (createProduct.isPending || isUploadingMedia) {
            return;
        }

        if (step === 1 && selectedImages.length === 0) {
            showToast({
                message: 'Select at least one product image or video before continuing.',
                type: 'error',
            });
            return;
        }

        const validationError = getProductFormError(step, {
            name: store.name,
            description: store.description,
            prices: productCurrencies.map((currency) => ({
                currency,
                amount: priceValues[currency] || '',
            })),
            productType: store.productType as 'Ready-to-wear' | 'Custom design',
            sizes: store.sizes,
            colors: store.colors,
            designs: store.designs,
            fabric: store.fabric,
            status: store.status === 'Draft' ? 'Draft' : 'Live',
        });

        if (validationError) {
            showToast({
                message: validationError,
                type: 'error',
            });
            return;
        }

        if (step < 3) {
            setStep(step + 1);
        } else {
            try {
                let preUploadedMedia: ProductUploadMediaInput[] = [];

                if (selectedImages.length > 0) {
                    setIsUploadingMedia(true);
                    preUploadedMedia = await uploadProductAssets(selectedImages);
                }

                await createProduct.mutateAsync(
                    {
                        ...buildProductPayload({
                        name: store.name,
                        description: store.description,
                        prices: productCurrencies.map((currency) => ({
                            currency,
                            amount: priceValues[currency] || '',
                        })),
                        productType: store.productType as 'Ready-to-wear' | 'Custom design',
                        sizes: store.sizes,
                        colors: store.colors,
                        designs: store.designs,
                        fabric: store.fabric,
                        status: store.status === 'Draft' ? 'Draft' : 'Live',
                        }),
                        preUploadedMedia,
                    },
                );

                showToast({
                    message: 'Product added successfully.',
                    type: 'success',
                });
                store.reset();
                setSelectedImages([]);
                setPriceValues({});
                goBackWithFallback(router, '/(tabs)/shop');
            } catch (error) {
                const message =
                    axios.isAxiosError(error) && error.response?.data?.message
                        ? error.response.data.message
                        : 'Failed to add product.';

                showToast({
                    message,
                    type: 'error',
                });
            } finally {
                setIsUploadingMedia(false);
            }
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader
                title="Add Product"
                onBack={() => step > 1 ? setStep(step - 1) : router.replace('/(tabs)/shop')}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.content}>
                    {step === 1 && (
                        <View style={styles.stepContainer}>
                            <Text style={styles.stepLabel}>Product Media</Text>
                            <TouchableOpacity style={styles.uploadBox} onPress={() => void handlePickImages()}>
                                {selectedImages.length > 0 ? (
                                    <View style={styles.selectedMediaWrap}>
                                        <View style={styles.selectedMediaHeader}>
                                            <Text style={styles.selectedMediaTitle}>{selectedImages.length} media selected</Text>
                                            <Text style={styles.selectedMediaHint}>Tap to add more</Text>
                                        </View>
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imagePreviewRow}>
                                            {selectedImages.map((image) => (
                                                <View key={image.uri} style={styles.previewCard}>
                                                    {image.mimeType.startsWith('video/') ? (
                                                        <View style={[styles.previewImage, styles.videoPreview]}>
                                                            <Ionicons name="videocam" size={24} color={Colors.white} />
                                                            <Text style={styles.videoPreviewText}>Video</Text>
                                                        </View>
                                                    ) : (
                                                        <Image source={{ uri: image.uri }} style={styles.previewImage} />
                                                    )}
                                                    <TouchableOpacity style={styles.previewRemove} onPress={() => handleRemoveImage(image.uri)}>
                                                        <Ionicons name="close" size={14} color={Colors.white} />
                                                    </TouchableOpacity>
                                                </View>
                                            ))}
                                        </ScrollView>
                                    </View>
                                ) : (
                                    <>
                                        <Ionicons name="cloud-upload-outline" size={32} color={Colors.textSecondary} />
                                        <Text style={styles.uploadText}>Tap to add photos or a video</Text>
                                        <Text style={styles.uploadSub}>6 photos only, or 5 photos and 1 video.</Text>
                                    </>
                                )}
                            </TouchableOpacity>

                            <Text style={styles.mediaHint}>
                                Upload up to {MAX_PRODUCT_MEDIA_COUNT} photos, or {MAX_PRODUCT_IMAGE_COUNT_WITH_VIDEO} photos plus {MAX_PRODUCT_VIDEO_COUNT} video. Video must be 30 MB max and 30 seconds max.
                            </Text>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Product Name</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="e.g. Trendy wears"
                                    value={store.name}
                                    onChangeText={(val) => store.updateField('name', val)}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Description</Text>
                                <TextInput
                                    style={[styles.input, { height: 100, paddingTop: 12 }]}
                                    placeholder="Model is wearing 'Size: Medium', other features like Navy Blue, grey, or black for professional settings."
                                    value={store.description}
                                    onChangeText={(val) => store.updateField('description', val)}
                                    multiline
                                />
                            </View>
                        </View>
                    )}

                    {step === 2 && (
                        <View style={styles.stepContainer}>
                            <Text style={styles.sectionTitle}>Product Type</Text>

                            <TouchableOpacity
                                style={[styles.typeBtn, store.productType === 'Ready-to-wear' && styles.typeBtnActive]}
                                onPress={() => store.updateField('productType', 'Ready-to-wear')}
                            >
                                <View style={[styles.radio, store.productType === 'Ready-to-wear' && styles.radioActive]}>
                                    {store.productType === 'Ready-to-wear' && <View style={styles.radioInner} />}
                                </View>
                                <Text style={styles.typeText}>Ready-to-wear</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.typeBtn, store.productType === 'Custom design' && styles.typeBtnActive]}
                                onPress={() => store.updateField('productType', 'Custom design')}
                            >
                                <View style={[styles.radio, store.productType === 'Custom design' && styles.radioActive]}>
                                    {store.productType === 'Custom design' && <View style={styles.radioInner} />}
                                </View>
                                <Text style={styles.typeText}>Custom design</Text>
                            </TouchableOpacity>

                            {store.productType === 'Ready-to-wear' ? (
                                <View style={styles.configBox}>
                                    <Text style={styles.label}>Base Price</Text>
                                    <View style={styles.priceRow}>
                                        {productCurrencies.map((currency) => (
                                            <View key={currency} style={styles.priceInputItem}>
                                                <Text style={styles.currencyLabel}>{currency}</Text>
                                                <TextInput
                                                    style={styles.priceInput}
                                                    value={priceValues[currency] || ''}
                                                    onChangeText={(val) =>
                                                        setPriceValues((current) => ({
                                                            ...current,
                                                            [currency]: formatNumericInput(val),
                                                        }))
                                                    }
                                                    keyboardType="numeric"
                                                    placeholder={`Enter ${currency} price`}
                                                />
                                            </View>
                                        ))}
                                    </View>
                                    {productCurrencies.length === 1 ? (
                                        <Text style={styles.hintText}>Add another preferred currency in business details to price this product in more than one currency.</Text>
                                    ) : null}

                                    <Text style={[styles.label, { marginTop: 24 }]}>Available Sizes</Text>
                                    <View style={styles.sizeRow}>
                                        {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map(size => (
                                            <TouchableOpacity
                                                key={size}
                                                style={[styles.sizeItem, store.sizes.includes(size) && styles.sizeItemActive]}
                                                onPress={() => store.updateField('sizes', store.sizes.includes(size) ? store.sizes.filter(s => s !== size) : [...store.sizes, size])}
                                            >
                                                <Text style={[styles.sizeText, store.sizes.includes(size) && styles.sizeTextActive]}>{size}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>

                                    <Text style={[styles.label, { marginTop: 24 }]}>Available Colors</Text>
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
                                        {store.colors.map((color, index) => (
                                            <View key={`${color}-${index}`} style={styles.colorBadge}>
                                                <Text style={styles.colorBadgeText}>{color}</Text>
                                                <TouchableOpacity onPress={() => handleRemoveColor(color)}>
                                                    <Ionicons name="close" size={14} color={Colors.text} />
                                                </TouchableOpacity>
                                            </View>
                                        ))}
                                    </View>

                                    <Text style={[styles.label, { marginTop: 24 }]}>Available Designs</Text>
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
                                        {store.designs.map((design, index) => (
                                            <View key={`${design}-${index}`} style={styles.colorBadge}>
                                                <Text style={styles.colorBadgeText}>{design}</Text>
                                                <TouchableOpacity onPress={() => handleRemoveDesign(design)}>
                                                    <Ionicons name="close" size={14} color={Colors.text} />
                                                </TouchableOpacity>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            ) : (
                                <View style={styles.configBox}>
                                    <Text style={styles.label}>Base Price</Text>
                                    <View style={styles.priceRow}>
                                        {productCurrencies.map((currency) => (
                                            <View key={currency} style={styles.priceInputItem}>
                                                <Text style={styles.currencyLabel}>{currency}</Text>
                                                <TextInput
                                                    style={styles.priceInput}
                                                    value={priceValues[currency] || ''}
                                                    onChangeText={(val) =>
                                                        setPriceValues((current) => ({
                                                            ...current,
                                                            [currency]: formatNumericInput(val),
                                                        }))
                                                    }
                                                    keyboardType="numeric"
                                                    placeholder={`Enter ${currency} price`}
                                                />
                                            </View>
                                        ))}
                                    </View>
                                    {productCurrencies.length === 1 ? (
                                        <Text style={styles.hintText}>Add another preferred currency in business details to price this product in more than one currency.</Text>
                                    ) : null}

                                    <Text style={[styles.label, { marginTop: 24 }]}>Available Colors</Text>
                                    <View style={styles.addRow}>
                                        <TextInput
                                            style={[styles.input, styles.addItemInput]}
                                            placeholder="e.g. Wine"
                                            value={colorInput}
                                            onChangeText={setColorInput}
                                        />
                                        <TouchableOpacity style={styles.addItemBtn} onPress={handleAddColor}>
                                            <Text style={styles.addItemBtnText}>Add</Text>
                                        </TouchableOpacity>
                                    </View>
                                    <View style={styles.colorRow}>
                                        {store.colors.map((color, index) => (
                                            <View key={`${color}-${index}`} style={styles.colorBadge}>
                                                <Text style={styles.colorBadgeText}>{color}</Text>
                                                <TouchableOpacity onPress={() => handleRemoveColor(color)}>
                                                    <Ionicons name="close" size={14} color={Colors.text} />
                                                </TouchableOpacity>
                                            </View>
                                        ))}
                                    </View>

                                    <Text style={[styles.label, { marginTop: 24 }]}>Available Designs</Text>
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
                                        {store.designs.map((design, index) => (
                                            <View key={`${design}-${index}`} style={styles.colorBadge}>
                                                <Text style={styles.colorBadgeText}>{design}</Text>
                                                <TouchableOpacity onPress={() => handleRemoveDesign(design)}>
                                                    <Ionicons name="close" size={14} color={Colors.text} />
                                                </TouchableOpacity>
                                            </View>
                                        ))}
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={[styles.label, { marginTop: 24 }]}>Fabric Type</Text>
                                        <View style={styles.addRow}>
                                            <TextInput
                                                style={[styles.input, styles.addItemInput]}
                                                placeholder="e.g. Lace"
                                                value={fabricInput}
                                                onChangeText={setFabricInput}
                                            />
                                            <TouchableOpacity style={styles.addItemBtn} onPress={handleApplyFabric}>
                                                <Text style={styles.addItemBtnText}>{store.fabric ? 'Update' : 'Add'}</Text>
                                            </TouchableOpacity>
                                        </View>
                                        {store.fabric ? (
                                            <View style={styles.fabricItem}>
                                                <Text style={styles.fabricName}>{store.fabric}</Text>
                                                <TouchableOpacity onPress={handleRemoveFabric}>
                                                    <Ionicons name="close" size={18} color={Colors.textSecondary} />
                                                </TouchableOpacity>
                                            </View>
                                        ) : null}
                                    </View>
                                </View>
                            )}
                        </View>
                    )}

                    {step === 3 && (
                        <View style={styles.stepContainer}>
                            <Text style={styles.sectionTitle}>Product Status</Text>
                            <View style={styles.statusBox}>
                                <TouchableOpacity style={styles.statusOption} onPress={() => store.updateField('status', 'Live')}>
                                    <Ionicons name={store.status === 'Live' ? "radio-button-on" : "radio-button-off"} size={24} color={store.status === 'Live' ? Colors.primary : Colors.textSecondary} />
                                    <View>
                                        <Text style={styles.statusName}>Live Listing</Text>
                                        <Text style={styles.statusDesc}>Your products are visible to customers on your shop gallery</Text>
                                    </View>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.statusOption} onPress={() => store.updateField('status', 'Draft')}>
                                    <Ionicons name={store.status === 'Draft' ? "radio-button-on" : "radio-button-off"} size={24} color={store.status === 'Draft' ? Colors.primary : Colors.textSecondary} />
                                    <View>
                                        <Text style={styles.statusName}>Draft</Text>
                                        <Text style={styles.statusDesc}>Save for later and continue at your convenience</Text>
                                    </View>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}

                <View style={styles.footer}>
                    <PrimaryButton
                        title={isUploadingMedia ? "Uploading media..." : createProduct.isPending ? "Adding..." : (step === 3 ? "Add Product" : "Continue")}
                        onPress={handleContinue}
                        disabled={createProduct.isPending || isUploadingMedia}
                    />
                </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        padding: 24,
    },
    stepContainer: {
        flex: 1,
    },
    stepLabel: {
        fontSize: 14,
        color: '#1C1917',
        fontWeight: '600',
        marginBottom: 12,
    },
    uploadBox: {
        width: '100%',
        minHeight: 160,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        borderStyle: 'dashed',
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
        overflow: 'hidden',
        paddingVertical: 16,
    },
    selectedMediaWrap: {
        width: '100%',
        gap: 14,
    },
    selectedMediaHeader: {
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    selectedMediaTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    selectedMediaHint: {
        fontSize: 12,
        color: Colors.primary,
        fontWeight: Typography.weights.medium,
    },
    imagePreviewRow: {
        paddingHorizontal: 16,
        alignItems: 'center',
        gap: 12,
    },
    previewCard: {
        width: 100,
        height: 100,
        borderRadius: 12,
        overflow: 'hidden',
        position: 'relative',
    },
    previewImage: {
        width: '100%',
        height: '100%',
    },
    videoPreview: {
        width: '100%',
        height: '100%',
        backgroundColor: '#111827',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    videoPreviewText: {
        color: Colors.white,
        fontSize: 12,
        fontWeight: Typography.weights.medium,
    },
    previewRemove: {
        position: 'absolute',
        top: 6,
        right: 6,
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: 'rgba(0,0,0,0.55)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    uploadText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginTop: 12,
    },
    uploadSub: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 4,
    },
    mediaHint: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 8,
        marginBottom: 20,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1C1917',
        marginBottom: 8,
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
    sectionTitle: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 24,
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
    configBox: {
        marginTop: 24,
    },
    priceRow: {
        flexDirection: 'row',
        gap: 12,
    },
    priceInputItem: {
        flex: 1,
        gap: 8,
    },
    currencyLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    priceInput: {
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 16,
        color: Colors.text,
        backgroundColor: '#FFFFFF',
    },
    hintText: {
        fontSize: 10,
        color: Colors.textSecondary,
        marginTop: 8,
    },
    sizeRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    sizeItem: {
        width: 48,
        height: 48,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: Colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sizeItemActive: {
        borderColor: Colors.gold,
        backgroundColor: '#FEFCE8',
    },
    sizeText: {
        fontSize: 12,
        color: Colors.text,
        fontWeight: Typography.weights.bold,
    },
    sizeTextActive: {
        color: Colors.gold,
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
    statusBox: {
        gap: 16,
    },
    statusOption: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    statusName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    statusDesc: {
        fontSize: 12,
        color: Colors.textSecondary,
        lineHeight: 18,
        paddingRight: 16,
    },
    footer: {
        marginTop: 32,
        marginBottom: 40,
    }
});
