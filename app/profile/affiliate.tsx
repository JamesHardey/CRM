import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/auth.store';
import { useAffiliates } from '../../src/hooks/useAffiliates';
import { formatDate } from '../../src/utils/helpers';
import { goBackWithFallback } from '../../src/utils/flow-navigation';

export default function AffiliateProgramScreen() {
    const router = useRouter();
    const user = useAuthStore((state) => state.user);
    const [page, setPage] = useState(1);
    
    const { applyMutation, getReferralsQuery } = useAffiliates(user?.affiliateStatus);
    const { data: referralData, isLoading: isReferralsLoading } = getReferralsQuery(page) as any;

    const signupLink = user?.referralCode
        ? `https://tool.cuttoshape.com/auth/signup?ref=${user.referralCode}`
        : '—';

    const handleCopy = async (text: string, label: string) => {
        try {
            await Share.share({
                message: text,
            });
            Alert.alert("Success", `${label} shared successfully!`);
        } catch (error: any) {
            Alert.alert("Error", error.message);
        }
    };

    const handleJoin = () => {
        applyMutation.mutate();
    };

    // --- Render logic based on status ---

    // 1. Rejected state
    if (user?.affiliateStatus === 'rejected') {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Affiliate Program" onBack={() => goBackWithFallback(router, '/more')} />
                <View style={styles.centerContent}>
                    <View style={[styles.emptyIconBox, { backgroundColor: '#FEF2F2' }]}>
                        <Ionicons name="close-circle-outline" size={40} color="#EF4444" />
                    </View>
                    <Text style={styles.sectionTitle}>Application Rejected</Text>
                    <Text style={styles.emptyText}>
                        Your affiliate request was rejected. Please contact support for more information or try again later.
                    </Text>
                    <PrimaryButton 
                        title="Back to Profile" 
                        onPress={() => goBackWithFallback(router, '/more')} 
                        style={{ marginTop: 24, width: '100%' }} 
                    />
                </View>
            </SafeAreaView>
        );
    }

    // 2. Not an affiliate state (Join screen)
    if (!user?.affiliateStatus || user.affiliateStatus === 'none') {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Affiliate Program" onBack={() => goBackWithFallback(router, '/more')} />
                <ScrollView contentContainerStyle={styles.centerContent}>
                    <View style={styles.emptyIconBox}>
                        <Ionicons name="people-outline" size={40} color={Colors.primary} />
                    </View>
                    <Text style={styles.heroTitle}>Become a Growth Partner</Text>
                    <Text style={styles.heroSubtitle}>
                        Join our affiliate program and earn rewards by referring new businesses to Cuttoshape.
                    </Text>
                    
                    <View style={styles.benefitList}>
                        <BenefitItem icon="cash-outline" text="Earn recurring commission on every referral" />
                        <BenefitItem icon="stats-chart-outline" text="Track your earnings in real-time" />
                        <BenefitItem icon="link-outline" text="Get your unique referral link immediately" />
                    </View>

                    <PrimaryButton 
                        title={applyMutation.isPending ? "Activating..." : "Join CuttoShape Affiliates"} 
                        onPress={handleJoin} 
                        loading={applyMutation.isPending}
                        style={{ width: '100%', marginTop: 32 }} 
                    />
                </ScrollView>
            </SafeAreaView>
        );
    }

    // 3. Accepted/Partner state (Dashboard)
    const isPartner = user.affiliateStatus === 'partner';

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Affiliate Program" onBack={() => goBackWithFallback(router, '/more')} />

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {isPartner && (
                    <View style={styles.partnerBanner}>
                        <View style={styles.partnerIcon}>
                            <Ionicons name="ribbon" size={24} color="#FBBF24" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.partnerTitle}>CuttoShape Partner</Text>
                            <Text style={styles.partnerSubtitle}>
                                You are a verified Partner. Enjoy exclusive benefits and higher rewards.
                            </Text>
                        </View>
                    </View>
                )}

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Your Referral Link</Text>
                    <View style={styles.copyInputRow}>
                        <TextInput style={styles.copyInput} value={signupLink} editable={false} />
                        <TouchableOpacity style={styles.copyBtn} onPress={() => handleCopy(signupLink, 'Referral link')}>
                            <Ionicons name="share-outline" size={18} color={Colors.primary} />
                            <Text style={styles.copyBtnText}>Share</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Referral Code</Text>
                    <View style={styles.copyInputRow}>
                        <TextInput style={styles.copyInput} value={user.referralCode || ''} editable={false} />
                        <TouchableOpacity style={styles.copyBtn} onPress={() => handleCopy(user.referralCode || '', 'Referral code')}>
                            <Ionicons name="copy-outline" size={18} color={Colors.primary} />
                            <Text style={styles.copyBtnText}>Copy</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={[styles.section, { borderTopWidth: 1, borderTopColor: '#FFFFFF', paddingTop: 24 }]}>
                    <View style={styles.sectionHeaderRow}>
                        <Text style={styles.sectionTitle}>Your Referrals</Text>
                        {referralData?.total > 0 && (
                            <View style={styles.totalBadge}>
                                <Text style={styles.totalBadgeText}>{referralData.total} Total</Text>
                            </View>
                        )}
                    </View>

                    {isReferralsLoading ? (
                        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 20 }} />
                    ) : !referralData?.referrals?.length ? (
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIconBox}>
                                <Ionicons name="people-outline" size={32} color={Colors.textSecondary} />
                            </View>
                            <Text style={styles.emptyText}>No referrals yet. Share your link to get started!</Text>
                        </View>
                    ) : (
                        <View style={styles.referralList}>
                            {referralData.referrals.map((ref: any, i: number) => (
                                <ReferralItem 
                                    key={i} 
                                    name={ref.name} 
                                    business={ref.businessName || ref.business || "—"} 
                                    date={ref.createdAt ? formatDate(new Date(ref.createdAt)) : "—"} 
                                />
                            ))}
                        </View>
                    )}
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

function BenefitItem({ icon, text }: { icon: any; text: string }) {
    return (
        <View style={styles.benefitItem}>
            <View style={styles.benefitIcon}>
                <Ionicons name={icon} size={20} color={Colors.primary} />
            </View>
            <Text style={styles.benefitText}>{text}</Text>
        </View>
    );
}

function ReferralItem({ name, business, date }: any) {
    return (
        <View style={styles.referralItem}>
            <View style={{ flex: 1 }}>
                <Text style={styles.referralName}>{name}</Text>
                <Text style={styles.referralBusiness}>{business}</Text>
            </View>
            <Text style={styles.referralDate}>{date}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    content: {
        flex: 1,
        padding: 24,
    },
    centerContent: {
        flex: 1,
        padding: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    heroTitle: {
        fontSize: 24,
        fontWeight: Typography.weights.extrabold,
        color: Colors.text,
        textAlign: 'center',
        marginBottom: 12,
    },
    heroSubtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 32,
    },
    benefitList: {
        width: '100%',
        gap: 20,
    },
    benefitItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    benefitIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: '#F0F9FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    benefitText: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: Typography.weights.medium,
        flex: 1,
    },
    partnerBanner: {
        flexDirection: 'row',
        backgroundColor: '#0EA5E9',
        borderRadius: 16,
        padding: 16,
        marginBottom: 24,
        alignItems: 'center',
        gap: 12,
    },
    partnerIcon: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    partnerTitle: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.white,
    },
    partnerSubtitle: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.9)',
        lineHeight: 18,
    },
    section: {
        marginBottom: 32,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 16,
    },
    totalBadge: {
        backgroundColor: '#F0F9FF',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 20,
    },
    totalBadgeText: {
        fontSize: 10,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    copyInputRow: {
        flexDirection: 'row',
        height: 52,
        gap: 12,
        marginBottom: 16,
    },
    copyInput: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 14,
        color: Colors.textSecondary,
    },
    copyBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        backgroundColor: '#F0F9FF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#B9E6FE',
        gap: 6,
    },
    copyBtnText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.primary,
    },
    referralList: {
        gap: 8,
    },
    referralItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#FFFFFF',
    },
    referralName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    referralBusiness: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    referralDate: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    emptyIconBox: {
        width: 80,
        height: 80,
        borderRadius: 24,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    emptyText: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
    }
});
