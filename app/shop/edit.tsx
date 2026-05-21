import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Image, Alert, FlatList } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useBusiness, useUpdateBusiness } from '../../src/hooks/useBusiness';
import { goBackWithFallback } from '../../src/utils/flow-navigation';
import { PhoneInput } from '../../src/components/PhoneInput';
import { BottomSheetModal } from '../../src/components/BottomSheetModal';
import { COUNTRIES, DEFAULT_COUNTRY, Country } from '../../src/constants/countries';
import { getEmojiImageUri } from '../../src/utils/emoji';
import { useBusinessBanner, useCreateBanner, useDeleteBanner, useUpdateBanner } from '../../src/hooks/useBanners';
import { MediaSkeleton } from '../../src/components/MediaSkeleton';
import { SkeletonForm } from '../../src/components/Skeleton';
import { SearchField } from '../../src/components/SearchField';
import { AccessRestrictedState } from '../../src/components/AccessRestrictedState';
import { useFeatureAccess } from '../../src/hooks/useFeatureAccess';
import { useSubscription } from '../../src/hooks/useSubscription';

const SUPPORTED_CURRENCIES = ['NGN', 'USD', 'GBP'] as const;

export default function EditShopScreen() {
    const router = useRouter();
    const {
        user,
        permissionsLoading,
        isBusinessOwner,
        canManageBusiness,
    } = useFeatureAccess();
    const { data: businessData, isLoading: isBusinessLoading } = useBusiness();
    const { data: bannerData, isLoading: isBannerLoading } = useBusinessBanner();
    const updateBusiness = useUpdateBusiness();
    const createBanner = useCreateBanner();
    const updateBanner = useUpdateBanner();
    const deleteBanner = useDeleteBanner();
    const { checkGate, isLoading: subscriptionLoading } = useSubscription();

    const [businessName, setBusinessName] = useState('');
    const [address, setAddress] = useState('');
    const [contact, setContact] = useState('');
    const [currency, setCurrency] = useState('NGN');
    const [otherCurrencies, setOtherCurrencies] = useState<string[]>([]);
    const [bannerImageUri, setBannerImageUri] = useState<string | null>(null);
    const [existingBannerImageUrl, setExistingBannerImageUrl] = useState<string | null>(null);
    const [existingBannerId, setExistingBannerId] = useState<string | null>(null);
    const [removeExistingBanner, setRemoveExistingBanner] = useState(false);
    const [selectedCountry, setSelectedCountry] = useState<Country>(DEFAULT_COUNTRY);
    const [isCountryModalVisible, setCountryModalVisible] = useState(false);
    const [countrySearchValue, setCountrySearchValue] = useState("");

    if (user && permissionsLoading && !isBusinessOwner) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Edit My Shop" onBack={() => goBackWithFallback(router, '/(tabs)/shop')} />
                <SkeletonForm fields={6} />
            </SafeAreaView>
        );
    }

    if (user && !canManageBusiness) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Edit My Shop" onBack={() => goBackWithFallback(router, '/(tabs)/shop')} />
                <AccessRestrictedState
                    title="Shop details are restricted"
                    message="Only the business owner or a staff role with business edit access can update shop details."
                    icon="storefront-outline"
                    actionLabel="Back to Shop"
                    onActionPress={() => goBackWithFallback(router, '/(tabs)/shop')}
                />
            </SafeAreaView>
        );
    }

    useEffect(() => {
        if (businessData) {
            setBusinessName(businessData.name || '');
            setAddress(businessData.address || '');
            setContact(businessData.primaryPhone || '');
            setCurrency(businessData.mainCurrency || 'NGN');
            setOtherCurrencies(businessData.otherCurrencies || []);
            setExistingBannerImageUrl(businessData.bannerImageUrl || null);
            
            if (businessData.country) {
                const foundCountry = COUNTRIES.find(c => c.name === businessData.country || c.code === businessData.country);
                if (foundCountry) setSelectedCountry(foundCountry);
            }
        }
    }, [businessData]);

    useEffect(() => {
        if (bannerData?.imageUrl) {
            setExistingBannerImageUrl(bannerData.imageUrl);
            setExistingBannerId(bannerData.id || null);
        } else if (businessData?.bannerImageUrl) {
            setExistingBannerImageUrl(businessData.bannerImageUrl);
            setExistingBannerId(null);
        }
    }, [bannerData, businessData]);

    const filteredCountries = COUNTRIES.filter((country) => {
        const query = countrySearchValue.trim().toLowerCase();
        if (!query) return true;
        return (
            country.name.toLowerCase().includes(query) ||
            country.code.toLowerCase().includes(query)
        );
    });

    const orderedCountries = React.useMemo(
        () => [
            selectedCountry,
            ...filteredCountries.filter(
                (country) => country.name !== selectedCountry.name,
            ),
        ],
        [filteredCountries, selectedCountry],
    );

    const handlePickBanner = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [16, 6],
                quality: 0.8,
            });

            if (!result.canceled && result.assets && result.assets[0]) {
                setBannerImageUri(result.assets[0].uri);
                setRemoveExistingBanner(false);
            }
        } catch (error) {
            Alert.alert("Error", "Failed to pick banner image");
        }
    };

    const displayedBannerUri = bannerImageUri || existingBannerImageUrl;
    const isSaving = updateBusiness.isPending || createBanner.isPending || updateBanner.isPending || deleteBanner.isPending;
    const hasMultipleCurrencies = checkGate('hasMultipleCurrencies');

    const handleSave = async () => {
        try {
            const normalizedOtherCurrencies = otherCurrencies.filter(
                (selectedCurrency) => selectedCurrency !== currency,
            );

            await updateBusiness.mutateAsync({
                data: {
                    name: businessName,
                    address: address,
                    country: selectedCountry.name,
                    phone: contact ? [contact] : [],
                    mainCurrency: currency,
                    otherCurrencies: hasMultipleCurrencies ? normalizedOtherCurrencies : [],
                }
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

            goBackWithFallback(router, '/(tabs)/shop');
        } catch (error) {
            Alert.alert("Error", "Failed to update business details");
        }
    };

    if (isBusinessLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Edit My Shop" />
                <SkeletonForm fields={6} />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Edit My Shop" />

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Business Details</Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Business Name</Text>
                        <TextInput
                            style={styles.input}
                            value={businessName}
                            onChangeText={setBusinessName}
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Country</Text>
                        <TouchableOpacity
                            style={styles.selectBtn}
                            onPress={() => setCountryModalVisible(true)}
                        >
                            <View style={styles.countryInfo}>
                                {getEmojiImageUri(selectedCountry.flag) ? (
                                    <Image
                                        source={{ uri: getEmojiImageUri(selectedCountry.flag) as string }}
                                        style={styles.selectFlagImage}
                                    />
                                ) : (
                                    <Text style={styles.flagEmoji}>{selectedCountry.flag}</Text>
                                )}
                                <Text style={styles.selectText}>{selectedCountry.name}</Text>
                            </View>
                            <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Address</Text>
                        <TextInput
                            style={styles.input}
                            value={address}
                            onChangeText={setAddress}
                            multiline
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <PhoneInput
                            label="Contact Number"
                            phoneNumber={contact}
                            onPhoneNumberChange={setContact}
                            selectedCountry={selectedCountry}
                            onCountryChange={setSelectedCountry}
                            helperText="Customer can contact you via this number"
                        />
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Shop Details</Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Main Currency</Text>
                        <View style={styles.currencyOptionRow}>
                            {SUPPORTED_CURRENCIES.map((option) => (
                                <TouchableOpacity
                                    key={option}
                                    style={[styles.currencyOption, currency === option && styles.currencyOptionActive]}
                                    onPress={() => {
                                        setCurrency(option);
                                        setOtherCurrencies((current) =>
                                            current.filter((item) => item !== option)
                                        );
                                    }}
                                >
                                    <Text style={[styles.currencyOptionText, currency === option && styles.currencyOptionTextActive]}>
                                        {option}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {subscriptionLoading ? (
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Other Currencies</Text>
                            <Text style={styles.hintText}>Checking your subscription features...</Text>
                        </View>
                    ) : hasMultipleCurrencies ? (
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Other Currencies</Text>
                            <View style={styles.currencyOptionRow}>
                                {SUPPORTED_CURRENCIES.filter((option) => option !== currency).map((option) => (
                                    <TouchableOpacity
                                        key={option}
                                        style={[styles.currencyOption, otherCurrencies.includes(option) && styles.currencyOptionActive]}
                                        onPress={() =>
                                            setOtherCurrencies((current) =>
                                                current.includes(option)
                                                    ? current.filter((item) => item !== option)
                                                    : [...current, option]
                                            )
                                        }
                                    >
                                        <Text style={[styles.currencyOptionText, otherCurrencies.includes(option) && styles.currencyOptionTextActive]}>
                                            {option}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                            <Text style={styles.hintText}>
                                Products will only show another currency after you enable one here.
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Other Currencies</Text>
                            <Text style={styles.hintText}>
                                Upgrade your plan to enable multiple currencies for your shop.
                            </Text>
                        </View>
                    )}

                    <View style={styles.bannerContainer}>
                        <Text style={styles.label}>Shop Banner</Text>
                        <View style={styles.bannerPlaceholder}>
                            {isBannerLoading || isBusinessLoading ? (
                                <MediaSkeleton width="100%" height="100%" />
                            ) : (
                                <>
                                    <Image
                                        source={{ uri: displayedBannerUri || 'https://via.placeholder.com/400x150' }}
                                        style={styles.bannerImg}
                                        resizeMode="cover"
                                    />
                                    <View style={styles.bannerOverlay}>
                                        <TouchableOpacity 
                                            style={[styles.bannerAction, styles.btnChange]} 
                                            onPress={handlePickBanner}
                                            activeOpacity={0.7}
                                        >
                                            <Text style={styles.actionText}>Change</Text>
                                        </TouchableOpacity>
                                        {displayedBannerUri && (
                                            <TouchableOpacity 
                                                style={[styles.bannerAction, styles.btnRemove]} 
                                                onPress={() => {
                                                    setBannerImageUri(null);
                                                    setExistingBannerImageUrl(null);
                                                    setRemoveExistingBanner(true);
                                                }}
                                                activeOpacity={0.7}
                                            >
                                                <Text style={[styles.actionText, styles.removeText]}>Remove</Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </>
                            )}
                        </View>
                        <Text style={styles.hintText}>Choose a banner that best fits your design style</Text>
                    </View>
                </View>

                <View style={styles.footer}>
                    <PrimaryButton
                        title={isSaving ? "Saving..." : "Save Changes"}
                        onPress={handleSave}
                        disabled={isSaving}
                    />
                </View>
            </ScrollView>

            <CountryModal
                visible={isCountryModalVisible}
                onClose={() => {
                    setCountryModalVisible(false);
                    setCountrySearchValue("");
                }}
                onSelect={(country) => {
                    setSelectedCountry(country);
                    setCountryModalVisible(false);
                    setCountrySearchValue("");
                }}
                searchValue={countrySearchValue}
                onSearchChange={setCountrySearchValue}
                countries={orderedCountries}
                selectedCountry={selectedCountry}
            />
        </SafeAreaView>
    );
}

function CountryModal({ 
    visible, 
    onClose, 
    onSelect, 
    searchValue, 
    onSearchChange, 
    countries,
    selectedCountry
}: { 
    visible: boolean; 
    onClose: () => void; 
    onSelect: (country: Country) => void;
    searchValue: string;
    onSearchChange: (val: string) => void;
    countries: Country[];
    selectedCountry: Country;
}) {
    return (
        <BottomSheetModal visible={visible} onClose={onClose}>
            <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Select Country</Text>
                    <TouchableOpacity onPress={onClose}>
                        <Ionicons name="close" size={24} color={Colors.text} />
                    </TouchableOpacity>
                </View>
                <SearchField
                    containerStyle={styles.searchWrapper}
                    inputStyle={styles.searchInput}
                    iconSize={18}
                    placeholder="Search country or code"
                    placeholderTextColor="#9CA3AF"
                    value={searchValue}
                    onChangeText={onSearchChange}
                />
                <FlatList
                    data={countries}
                    keyExtractor={(item) => item.name}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.modalListContent}
                    style={styles.modalFlatList}
                    renderItem={({ item }) => {
                        const flagUri = getEmojiImageUri(item.flag);
                        const isSelected = item.name === selectedCountry.name;

                        return (
                            <TouchableOpacity
                                style={[
                                    styles.countryOption,
                                    isSelected && styles.modalItemSelected,
                                ]}
                                onPress={() => onSelect(item)}
                            >
                                <View style={styles.modalItemRow}>
                                    {flagUri ? (
                                        <Image
                                            source={{ uri: flagUri }}
                                            style={styles.modalFlagImage}
                                        />
                                    ) : (
                                        <Text style={styles.modalItemFlag}>{item.flag}</Text>
                                    )}
                                    <View style={styles.modalTextGroup}>
                                        <Text style={styles.modalItemText}>{item.name}</Text>
                                        <Text style={styles.modalItemCode}>{item.code}</Text>
                                    </View>
                                    {isSelected ? (
                                        <Ionicons
                                            name="checkmark-circle"
                                            size={20}
                                            color={Colors.primary}
                                        />
                                    ) : null}
                                </View>
                            </TouchableOpacity>
                        );
                    }}
                />
            </View>
        </BottomSheetModal>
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
    section: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 24,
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
        fontSize: 16,
        color: Colors.text,
    },
    hintText: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 4,
    },
    currencyOptionRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    currencyOption: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: '#FFFFFF',
    },
    currencyOptionActive: {
        borderColor: Colors.gold,
        backgroundColor: '#FEFCE8',
    },
    currencyOptionText: {
        fontSize: 14,
        color: Colors.text,
    },
    currencyOptionTextActive: {
        color: Colors.gold,
        fontWeight: Typography.weights.bold,
    },
    selectBtn: {
        height: 52,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FFFFFF',
    },
    selectText: {
        fontSize: 16,
        color: Colors.text,
    },
    bannerContainer: {
        marginTop: 8,
    },
    bannerPlaceholder: {
        width: '100%',
        height: 150,
        borderRadius: 12,
        overflow: 'hidden',
        marginTop: 8,
        position: 'relative',
    },
    bannerImg: {
        width: '100%',
        height: '100%',
    },
    bannerOverlay: {
        position: 'absolute',
        top: 12,
        right: 12,
        flexDirection: 'row',
        gap: 8,
    },
    countryInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    flagEmoji: {
        fontSize: 20,
    },
    selectFlagImage: {
        width: 24,
        height: 18,
        borderRadius: 3,
        marginRight: 10,
    },
    bannerAction: {
        backgroundColor: Colors.white,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#E2E8F0",
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    btnChange: {
        borderColor: "#E2E8F0",
    },
    btnRemove: {
        borderColor: "#FEE2E2",
    },
    actionText: {
        fontSize: 14,
        fontWeight: "600",
        color: Colors.primary,
        fontFamily: Typography.secondary,
    },
    removeText: {
        color: "#EF4444",
    },
    footer: {
        marginTop: 16,
        marginBottom: 40,
    },
    modalContent: {
        width: "100%",
        backgroundColor: Colors.white,
    },
    searchWrapper: {
        flexDirection: "row",
        alignItems: "center",
        marginHorizontal: 24,
        marginTop: 16,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: "#E2E8F0",
        borderRadius: 12,
        paddingHorizontal: 14,
        height: 48,
        backgroundColor: "#FFFFFF",
    },
    searchInput: {
        flex: 1,
        marginLeft: 10,
        fontSize: 14,
        color: "#1C1917",
        fontFamily: Typography.secondary,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    modalFlatList: {
        maxHeight: 400,
    },
    modalListContent: {
        paddingBottom: 24,
    },
    countryOption: {
        flexDirection: 'row',
        paddingHorizontal: 24,
        paddingVertical: 14,
    },
    modalItemSelected: {
        backgroundColor: "#F1FAFE",
    },
    modalItemRow: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },
    modalTextGroup: {
        flex: 1,
    },
    modalItemFlag: {
        fontSize: 20,
        marginRight: 12,
    },
    modalFlagImage: {
        width: 24,
        height: 18,
        borderRadius: 3,
        marginRight: 12,
    },
    modalItemText: {
        fontSize: 15,
        color: "#1C1917",
        fontWeight: "500",
    },
    modalItemCode: {
        fontSize: 13,
        color: "#78716C",
    }
});
