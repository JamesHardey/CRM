import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Image, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Rect } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { AccessRestrictedState } from '../../src/components/AccessRestrictedState';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { useBusiness, useUpdateBusiness } from '../../src/hooks/useBusiness';
import { useBusinessBanner, useCreateBanner, useDeleteBanner, useUpdateBanner } from '../../src/hooks/useBanners';
import { useMe, usePermissions } from '../../src/hooks/useAuth';
import { useToast } from '../../src/components/Toast';
import { PhoneInput } from '../../src/components/PhoneInput';
import { BottomSheetModal } from '../../src/components/BottomSheetModal';
import { COUNTRIES, DEFAULT_COUNTRY, Country } from '../../src/constants/countries';
import { getEmojiImageUri } from '../../src/utils/emoji';
import { goBackWithFallback } from '../../src/utils/flow-navigation';
import { SkeletonForm } from '../../src/components/Skeleton';
import { SearchField } from '../../src/components/SearchField';
import { useSubscription } from '../../src/hooks/useSubscription';

const SUPPORTED_CURRENCIES = ['NGN', 'USD', 'GBP'] as const;

export default function EditBusinessDetailsScreen() {
    const router = useRouter();
    const { showToast } = useToast();
    const { data: user } = useMe();
    const { data: permissions } = usePermissions(!!user);
    const { data: business, isLoading } = useBusiness();
    const { data: banner } = useBusinessBanner();
    const { checkGate, isLoading: subscriptionLoading } = useSubscription();
    const updateBusiness = useUpdateBusiness();
    const createBanner = useCreateBanner();
    const updateBanner = useUpdateBanner();
    const deleteBanner = useDeleteBanner();

    const [businessName, setBusinessName] = useState('');
    const [address, setAddress] = useState('');
    const [phone, setPhone] = useState('');
    const [description, setDescription] = useState('');
    const [bannerImageUri, setBannerImageUri] = useState<string | null>(null);
    const [existingBannerImageUrl, setExistingBannerImageUrl] = useState<string | null>(null);
    const [existingBannerId, setExistingBannerId] = useState<string | null>(null);
    const [removeExistingBanner, setRemoveExistingBanner] = useState(false);
    const [mainCurrency, setMainCurrency] = useState<typeof SUPPORTED_CURRENCIES[number]>('NGN');
    const [otherCurrencies, setOtherCurrencies] = useState<string[]>([]);
    const [selectedCountry, setSelectedCountry] = useState<Country>(DEFAULT_COUNTRY);
    const [countrySearchValue, setCountrySearchValue] = useState('');
    const [isCountryModalVisible, setIsCountryModalVisible] = useState(false);

    useEffect(() => {
        if (!business) {
            return;
        }

        setBusinessName(business.name || '');
        setAddress(business.address || '');
        setDescription(business.description || '');
        setMainCurrency((business.mainCurrency || 'NGN') as typeof SUPPORTED_CURRENCIES[number]);
        setOtherCurrencies(business.otherCurrencies || []);
        setExistingBannerImageUrl(business.bannerImageUrl || null);

        const matchedCountry = COUNTRIES.find((item) => item.name === business.country);
        const nextCountry = matchedCountry || DEFAULT_COUNTRY;

        setSelectedCountry(nextCountry);

        const normalizedPhone = (business.primaryPhone || '').replace(nextCountry.code, '').replace(/\D/g, '');
        setPhone(normalizedPhone);
    }, [business]);

    useEffect(() => {
        setExistingBannerImageUrl(banner?.imageUrl || null);
        setExistingBannerId(banner?.id || null);
    }, [banner]);

    const selectedCountryFlagUri = getEmojiImageUri(selectedCountry.flag);
    const availableOtherCurrencies = useMemo(
        () => SUPPORTED_CURRENCIES.filter((currency) => currency !== mainCurrency),
        [mainCurrency],
    );
    const orderedCountries = useMemo(() => {
        const query = countrySearchValue.trim().toLowerCase();
        const filteredCountries = COUNTRIES.filter((item) => {
            if (!query) {
                return true;
            }

            return (
                item.name.toLowerCase().includes(query) ||
                item.code.toLowerCase().includes(query)
            );
        });

        return [
            selectedCountry,
            ...filteredCountries.filter((item) => item.name !== selectedCountry.name),
        ];
    }, [countrySearchValue, selectedCountry]);

    const canManageBusiness =
        !!user?.isBusinessOwner || !!permissions?.business?.edit;

    const toggleOtherCurrency = (currency: string) => {
        setOtherCurrencies((current) =>
            current.includes(currency)
                ? current.filter((item) => item !== currency)
                : [...current, currency],
        );
    };

    const handleSelectMainCurrency = (currency: typeof SUPPORTED_CURRENCIES[number]) => {
        setMainCurrency(currency);
        setOtherCurrencies((current) => current.filter((item) => item !== currency));
    };

    const handlePickBanner = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [3, 1],
            quality: 1,
        });

        if (!result.canceled) {
            setBannerImageUri(result.assets[0].uri);
            setRemoveExistingBanner(false);
        }
    };

    const displayedBannerUri = bannerImageUri || existingBannerImageUrl;
    const hasMultipleCurrencies = checkGate('hasMultipleCurrencies');

    const handleSave = async () => {
        try {
            await updateBusiness.mutateAsync({
                data: {
                    name: businessName.trim(),
                    country: selectedCountry.name,
                    address: address.trim() || undefined,
                    phone: phone.trim() ? [`${selectedCountry.code}${phone.trim()}`] : [],
                    mainCurrency,
                    otherCurrencies: hasMultipleCurrencies ? otherCurrencies : [],
                    description: description.trim() || undefined,
                },
            });

            if (removeExistingBanner && existingBannerId) {
                await deleteBanner.mutateAsync(existingBannerId);
                setExistingBannerId(null);
                setExistingBannerImageUrl(null);
            } else if (bannerImageUri) {
                if (existingBannerId) {
                    await updateBanner.mutateAsync({
                        id: existingBannerId,
                        data: {
                            businessName: businessName.trim() || undefined,
                            bannerImageUri,
                        },
                    });
                } else {
                    const response = await createBanner.mutateAsync({
                        businessName: businessName.trim() || undefined,
                        bannerImageUri,
                    });
                    setExistingBannerId(response?.data?.banner?.id || response?.banner?.id || null);
                }
            }

            showToast({
                message: 'Business details updated successfully.',
                type: 'success',
            });
            goBackWithFallback(router, '/more');
        } catch (error) {
            const message =
                axios.isAxiosError(error) && error.response?.data?.message
                    ? error.response.data.message
                    : 'Failed to update business details.';

            showToast({
                message,
                type: 'error',
            });
        }
    };

    if (user && !canManageBusiness) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Edit Business Details" onBack={() => goBackWithFallback(router, '/more')} />
                <AccessRestrictedState
                    title="Business details are restricted"
                    message="Only the business owner or a staff role with business edit access can update business details."
                    icon="business-outline"
                    actionLabel="Back to More"
                    onActionPress={() => goBackWithFallback(router, '/more')}
                />
            </SafeAreaView>
        );
    }

    if (isLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Edit Business Details" onBack={() => goBackWithFallback(router, '/more')} />
                <SkeletonForm fields={7} />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Edit Business Details" onBack={() => goBackWithFallback(router, '/more')} />

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={styles.sectionTitle}>Business Details</Text>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Business name</Text>
                    <TextInput style={styles.input} value={businessName} onChangeText={setBusinessName} />
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Country</Text>
                    <TouchableOpacity style={styles.select} onPress={() => setIsCountryModalVisible(true)} activeOpacity={0.7}>
                        <View style={styles.selectValue}>
                            {selectedCountryFlagUri ? (
                                <Image source={{ uri: selectedCountryFlagUri }} style={styles.selectFlagImage} />
                            ) : (
                                <Text style={styles.selectFlag}>{selectedCountry.flag}</Text>
                            )}
                            <Text style={styles.selectText}>{selectedCountry.name}</Text>
                        </View>
                        <Ionicons name="chevron-down" size={20} color="#78716C" />
                    </TouchableOpacity>
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Address</Text>
                    <TextInput style={[styles.input, styles.textArea]} value={address} onChangeText={setAddress} multiline />
                </View>

                <PhoneInput
                    label="Contact number"
                    phoneNumber={phone}
                    onPhoneNumberChange={setPhone}
                    selectedCountry={selectedCountry}
                    onCountryChange={setSelectedCountry}
                    helperText="Customers can contact you using this number."
                />

                <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Currencies</Text>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Main currency</Text>
                    <View style={styles.optionRow}>
                        {SUPPORTED_CURRENCIES.map((currency) => (
                            <TouchableOpacity
                                key={currency}
                                style={[styles.currencyOption, mainCurrency === currency && styles.currencyOptionActive]}
                                onPress={() => handleSelectMainCurrency(currency)}
                            >
                                <Text style={[styles.currencyText, mainCurrency === currency && styles.currencyTextActive]}>
                                    {currency}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {subscriptionLoading ? (
                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Other currencies</Text>
                        <Text style={styles.hintText}>Checking your subscription features...</Text>
                    </View>
                ) : hasMultipleCurrencies ? (
                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Other currencies</Text>
                        <View style={styles.optionRow}>
                            {availableOtherCurrencies.map((currency) => (
                                <TouchableOpacity
                                    key={currency}
                                    style={[styles.currencyOption, otherCurrencies.includes(currency) && styles.currencyOptionActive]}
                                    onPress={() => toggleOtherCurrency(currency)}
                                >
                                    <Text style={[styles.currencyText, otherCurrencies.includes(currency) && styles.currencyTextActive]}>
                                        {currency}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <Text style={styles.hintText}>These map to backend `otherCurrencies` and exclude your main currency automatically.</Text>
                    </View>
                ) : (
                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Other currencies</Text>
                        <Text style={styles.hintText}>Upgrade your plan to enable multiple currencies for your business.</Text>
                    </View>
                )}

                <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Shop Flow</Text>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Shop Banner (Optional)</Text>
                    <TouchableOpacity
                        style={[
                            styles.bannerPlaceholder,
                            displayedBannerUri && styles.bannerActive,
                        ]}
                        onPress={() => void handlePickBanner()}
                        activeOpacity={0.7}
                    >
                        {displayedBannerUri ? (
                            <View style={styles.currentBannerWrap}>
                                <Image source={{ uri: displayedBannerUri }} style={styles.currentBannerImage} />
                                <View style={styles.currentBannerOverlay}>
                                    <TouchableOpacity style={styles.overlayButton} onPress={() => void handlePickBanner()}>
                                        <Text style={styles.overlayButtonText}>Change</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.overlayButton, styles.removeButton]}
                                        onPress={() => {
                                            setBannerImageUri(null);
                                            setExistingBannerImageUrl(null);
                                            setRemoveExistingBanner(true);
                                        }}
                                    >
                                        <Text style={[styles.overlayButtonText, styles.removeButtonText]}>Remove</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ) : (
                            <>
                                <View style={StyleSheet.absoluteFill}>
                                    <Svg height="100%" width="100%">
                                        <Rect
                                            x="0.5"
                                            y="0.5"
                                            width="99.5%"
                                            height="99.5%"
                                            rx="16"
                                            ry="16"
                                            fill="transparent"
                                            stroke="#E7E5E4"
                                            strokeWidth="1"
                                            strokeDasharray="8 8"
                                        />
                                    </Svg>
                                </View>
                                <View style={styles.uploadContent}>
                                    <Ionicons name="cloud-upload-outline" size={28} color="#78716C" />
                                    <Text style={styles.uploadTitle}>Upload banner image</Text>
                                    <Text style={styles.uploadSubtitle}>Recommended: 1200×400</Text>
                                </View>
                            </>
                        )}
                    </TouchableOpacity>
                    <Text style={styles.hintText}>Add a banner to make your shop stand out.</Text>
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Shop description</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        value={description}
                        onChangeText={setDescription}
                        multiline
                    />
                </View>

                <View style={{ height: 24 }} />
                <PrimaryButton
                    title={updateBusiness.isPending ? 'Saving...' : 'Save Changes'}
                    onPress={handleSave}
                    disabled={updateBusiness.isPending}
                />
                <View style={{ height: 40 }} />
            </ScrollView>

            <BottomSheetModal visible={isCountryModalVisible} onClose={() => setIsCountryModalVisible(false)}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Select country</Text>
                        <TouchableOpacity onPress={() => setIsCountryModalVisible(false)}>
                            <Ionicons name="close" size={24} color="#1C1917" />
                        </TouchableOpacity>
                    </View>
                    <SearchField
                        containerStyle={styles.searchWrapper}
                        inputStyle={styles.searchInput}
                        iconSize={18}
                        placeholder="Search country or code"
                        placeholderTextColor="#9CA3AF"
                        value={countrySearchValue}
                        onChangeText={setCountrySearchValue}
                    />
                    <FlatList
                        data={orderedCountries}
                        keyExtractor={(item) => item.name}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={styles.modalListContent}
                        renderItem={({ item }) => {
                            const flagUri = getEmojiImageUri(item.flag);
                            const isSelected = item.name === selectedCountry.name;

                            return (
                                <TouchableOpacity
                                    style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                                    onPress={() => {
                                        setSelectedCountry(item);
                                        setCountrySearchValue('');
                                        setIsCountryModalVisible(false);
                                    }}
                                >
                                    <View style={styles.modalItemRow}>
                                        {flagUri ? (
                                            <Image source={{ uri: flagUri }} style={styles.modalFlagImage} />
                                        ) : (
                                            <Text style={styles.modalItemFlag}>{item.flag}</Text>
                                        )}
                                        <View style={styles.modalTextGroup}>
                                            <Text style={styles.modalItemText}>{item.name}</Text>
                                            <Text style={styles.modalItemCode}>{item.code}</Text>
                                        </View>
                                        {isSelected ? <Ionicons name="checkmark-circle" size={20} color="#0D96D4" /> : null}
                                    </View>
                                </TouchableOpacity>
                            );
                        }}
                    />
                </View>
            </BottomSheetModal>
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
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.white,
    },
    content: {
        flex: 1,
        padding: 24,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 20,
    },
    formGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 12,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
        marginBottom: 8,
    },
    input: {
        minHeight: 52,
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 14,
        color: Colors.text,
    },
    select: {
        minHeight: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.white,
    },
    selectValue: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    selectFlagImage: {
        width: 22,
        height: 16,
        borderRadius: 3,
    },
    selectFlag: {
        fontSize: 18,
    },
    selectText: {
        fontSize: 14,
        color: Colors.text,
    },
    textArea: {
        height: 100,
        paddingTop: 16,
        textAlignVertical: 'top',
    },
    bannerPlaceholder: {
        minHeight: 132,
        borderRadius: 16,
        justifyContent: 'center',
        overflow: 'hidden',
        marginTop: 4,
        backgroundColor: '#FAFAF9',
    },
    bannerActive: {
        borderWidth: 1,
        borderColor: '#E7E5E4',
    },
    imageWrapper: {
        padding: 20,
        gap: 16,
    },
    currentBannerWrap: {
        width: '100%',
        height: 160,
        position: 'relative',
    },
    currentBannerImage: {
        width: '100%',
        height: '100%',
    },
    currentBannerOverlay: {
        position: 'absolute',
        top: 12,
        right: 12,
        flexDirection: 'row',
        gap: 8,
    },
    bannerTextWrap: {
        gap: 4,
    },
    bannerTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    bannerSubtext: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    bannerActions: {
        flexDirection: 'row',
        gap: 8,
    },
    overlayButton: {
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 10,
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    overlayButtonText: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    removeButton: {
        backgroundColor: '#FEF2F2',
        borderColor: '#FECACA',
    },
    removeButtonText: {
        color: '#DC2626',
    },
    uploadContent: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 24,
        paddingHorizontal: 16,
    },
    uploadTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    uploadSubtitle: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    optionRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    currencyOption: {
        minWidth: 88,
        height: 44,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 16,
        backgroundColor: Colors.white,
    },
    currencyOptionActive: {
        borderColor: Colors.gold,
        backgroundColor: '#FEFCE8',
    },
    currencyText: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
    },
    currencyTextActive: {
        color: Colors.gold,
        fontWeight: Typography.weights.bold,
    },
    hintText: {
        marginTop: 10,
        fontSize: 11,
        color: Colors.textSecondary,
        lineHeight: 16,
    },
    modalContent: {
        width: '100%',
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingTop: 8,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    searchWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 24,
        marginTop: 16,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        paddingHorizontal: 14,
        height: 48,
        backgroundColor: '#FFFFFF',
    },
    searchInput: {
        flex: 1,
        marginLeft: 10,
        fontSize: 14,
        color: Colors.text,
    },
    modalListContent: {
        paddingHorizontal: 24,
        paddingBottom: 24,
    },
    modalItem: {
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    modalItemSelected: {
        backgroundColor: '#FFFFFF',
    },
    modalItemRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    modalFlagImage: {
        width: 22,
        height: 16,
        borderRadius: 3,
        marginRight: 12,
    },
    modalItemFlag: {
        fontSize: 18,
        marginRight: 12,
    },
    modalTextGroup: {
        flex: 1,
    },
    modalItemText: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: Typography.weights.medium,
    },
    modalItemCode: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
});
