import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Share, StatusBar, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import Svg, { Path, G, Rect, Circle, ClipPath, Defs } from 'react-native-svg';
import { getEmojiImageUri } from '../../src/utils/emoji';
import { useAuthStore } from '../../src/stores/auth.store';

const SuccessCheckIcon = () => (
  <Svg width="101" height="100" viewBox="0 0 101 100" fill="none">
    <Rect x="24.8789" y="24.1069" width="51.7857" height="51.7857" rx="25.8929" fill="#00CB6A" />
    <G clipPath="url(#clip0_312_442)">
      <Path
        d="M61.4744 42.6462C62.0847 43.2566 62.0847 44.2478 61.4744 44.8582L48.9744 57.3582C48.364 57.9685 47.3728 57.9685 46.7625 57.3582L40.5125 51.1082C39.9021 50.4978 39.9021 49.5066 40.5125 48.8962C41.1228 48.2859 42.114 48.2859 42.7244 48.8962L47.8708 54.0378L59.2673 42.6462C59.8777 42.0359 60.8689 42.0359 61.4792 42.6462H61.4744Z"
        fill="white"
      />
    </G>
    <Path
      d="M81.1016 82.7554C82.5143 82.9102 85.5246 84.5222 86.7125 86.304C87.9003 88.0857 88.5752 91.1694 88.6742 92.5553"
      stroke="#BAE0DB"
      strokeWidth="1.54337"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M24.6774 65.0858C23.0441 66.9665 18.7677 70.342 14.729 68.7978C9.68051 66.8675 9.82899 63.8979 11.4623 62.71C13.0956 61.5221 15.3229 63.4525 15.7683 65.0858C16.2138 66.719 15.4714 72.213 11.4623 74.2917C7.45325 76.3705 2.10784 75.3311 0.771484 74.2917"
      stroke="#EFE0FF"
      strokeWidth="1.54337"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M89.046 12.5229C87.1157 12.2754 83.0769 13.4137 82.3642 19.9471C81.6515 26.4804 75.9299 27.8168 73.1582 27.6683"
      stroke="#5D32E3"
      strokeWidth="1.54337"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx="16.2882" cy="39.4396" r="3.56358" fill="#F99A3D" />
    <Circle cx="37.8368" cy="11.4832" r="2.96957" fill="#FFE7EE" />
    <Circle cx="46.895" cy="17.1162" r="1.77193" fill="#FFE7EE" />
    <Circle cx="94.2412" cy="50.7451" r="3.19237" fill="#EFE0FF" />
    <Circle cx="27.8701" cy="86.9751" r="3.19237" fill="#FFE7EE" />
    <Circle cx="67.6631" cy="96.3296" r="3.19237" fill="#F9D2DD" />
    <Circle cx="57.7895" cy="93.1372" r="1.77196" fill="#3D5CFF" />
    <Defs>
      <ClipPath id="clip0_312_442">
        <Rect width="21.875" height="25" fill="white" transform="translate(40.0566 37.5)" />
      </ClipPath>
    </Defs>
  </Svg>
);

const TipIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <Path d="M5.49911 12H10.4991V13H5.49911V12ZM6.49911 14H9.49911V15H6.49911V14ZM7.99911 1C6.67302 1 5.40126 1.52678 4.46357 2.46447C3.52589 3.40215 2.99911 4.67392 2.99911 6C2.96529 6.72667 3.10449 7.45098 3.40526 8.11335C3.70602 8.77572 4.15974 9.35722 4.72911 9.81C5.22911 10.275 5.49911 10.54 5.49911 11H6.49911C6.49911 10.08 5.94411 9.565 5.40411 9.07C4.93679 8.71213 4.56434 8.24514 4.3194 7.70992C4.07445 7.1747 3.96448 6.58759 3.99911 6C3.99911 4.93913 4.42053 3.92172 5.17068 3.17157C5.92083 2.42143 6.93824 2 7.99911 2C9.05997 2 10.0774 2.42143 10.8275 3.17157C11.5777 3.92172 11.9991 4.93913 11.9991 6C12.0332 6.58802 11.9224 7.17541 11.6766 7.71067C11.4308 8.24592 11.0573 8.71267 10.5891 9.07C10.0541 9.57 9.49911 10.07 9.49911 11H10.4991C10.4991 10.54 10.7641 10.275 11.2691 9.805C11.8381 9.35299 12.2916 8.77235 12.5924 8.11085C12.8931 7.44935 13.0325 6.72589 12.9991 6C12.9991 5.34339 12.8698 4.69321 12.6185 4.08658C12.3672 3.47995 11.9989 2.92876 11.5346 2.46447C11.0703 2.00017 10.5192 1.63188 9.91252 1.3806C9.3059 1.12933 8.65572 1 7.99911 1Z" fill="#D4AF37" />
  </Svg>
);

const LinkTagIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <Path d="M6.5875 12.24C6.2125 12.6145 5.70417 12.8249 5.17416 12.8249C4.64416 12.8249 4.13583 12.6145 3.76083 12.24C3.3863 11.865 3.17592 11.3567 3.17592 10.8267C3.17592 10.2967 3.3863 9.78834 3.76083 9.41334L5.6475 7.52667L4.7075 6.58667L2.82083 8.47334C2.19642 9.09869 1.8457 9.94629 1.8457 10.83C1.8457 11.7137 2.19642 12.5613 2.82083 13.1867C3.47416 13.8333 4.32083 14.16 5.18083 14.16C6.04083 14.16 6.8875 13.8333 7.54083 13.1867L9.4275 11.3L8.4875 10.36L6.60083 12.2467L6.5875 12.24ZM8.47416 2.81334L6.5875 4.7L7.5275 5.64L9.41416 3.75334C9.78917 3.3788 10.2975 3.16843 10.8275 3.16843C11.3575 3.16843 11.8658 3.3788 12.2408 3.75334C12.6154 4.12834 12.8257 4.63667 12.8257 5.16667C12.8257 5.69667 12.6154 6.205 12.2408 6.58L10.3542 8.46667L11.2942 9.40667L13.1808 7.52C13.8052 6.89465 14.156 6.04706 14.156 5.16334C14.156 4.27962 13.8052 3.43202 13.1808 2.80667C12.5555 2.18226 11.7079 1.83154 10.8242 1.83154C9.94045 1.83154 9.09285 2.18226 8.4675 2.80667L8.47416 2.81334Z" fill="#0D96D4" />
    <Path d="M11.2992 5.6402L10.8259 5.17353L10.3592 4.7002L7.52589 7.52686L4.69922 10.3602L5.17255 10.8269L5.63922 11.3002L8.47255 8.47353L11.2992 5.6402Z" fill="#0D96D4" />
  </Svg>
);

export default function BusinessOnboardingSuccess() {
    const router = useRouter();
    const { setIsPublishingOnboarding } = useAuthStore();
    const partyEmojiUri = getEmojiImageUri('🎉');
    const starEmojiUri = getEmojiImageUri('🤩');

    useEffect(() => {
        return () => {
            setIsPublishingOnboarding(false);
        };
    }, [setIsPublishingOnboarding]);

    const handleShare = async () => {
        try {
            await Share.share({
                message: 'Check out my new shop on Cuttoshape! https://adire.designs.by.ada',
            });
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />
            <View style={styles.content}>
                <View style={styles.successIconContainer}>
                    <SuccessCheckIcon />
                </View>

                <View style={styles.titleRow}>
                    <Text style={styles.title}>Your shop is live</Text>
                    {partyEmojiUri ? <Image source={{ uri: partyEmojiUri }} style={styles.titleEmoji} /> : null}
                    {starEmojiUri ? <Image source={{ uri: starEmojiUri }} style={styles.titleEmoji} /> : null}
                </View>
                <Text style={styles.subtitle}>
                    Congratulations! Your online shop is ready to accept orders
                </Text>

                <View style={styles.linkCard}>
                    <View style={styles.linkContainer}>
                        <LinkTagIcon />
                        <Text style={styles.linkText}>adire-designs-by-ada.cuttoshape.com</Text>
                    </View>
                    <View style={styles.linkActions}>
                        <TouchableOpacity style={[styles.linkAction, styles.whatsappAction]} onPress={handleShare}>
                            <FontAwesome name="whatsapp" size={18} color={Colors.white} />
                            <Text style={styles.linkActionTextWhite}>Share on WhatsApp</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.linkAction} onPress={handleShare}>
                            <Ionicons name="copy-outline" size={18} color="#1C1917" />
                            <Text style={styles.linkActionText}>Copy & Share link</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.tipsSection}>
                    <Text style={styles.tipsTitle}>Quick Tips</Text>
                    <View style={styles.tipItem}>
                        <TipIcon />
                        <Text style={styles.tipText}>Add products to attract customers</Text>
                    </View>
                    <View style={styles.tipItem}>
                        <TipIcon />
                        <Text style={styles.tipText}>Share your shop link on social media</Text>
                    </View>
                    <View style={styles.tipItem}>
                        <TipIcon />
                        <Text style={styles.tipText}>Start adding customers</Text>
                    </View>
                </View>
            </View>

            <View style={styles.footer}>
                <PrimaryButton
                    title="Go to Dashboard"
                    onPress={() => {
                        setIsPublishingOnboarding(false);
                        router.replace('/(tabs)');
                    }}
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F1FAFE',
    },
    content: {
        flex: 1,
        paddingHorizontal: 24,
        alignItems: 'center',
        paddingTop: 40,
    },
    successIconContainer: {
        marginBottom: 20,
    },
    title: {
        fontSize: 22,
        fontWeight: Typography.weights.medium,
        color: '#1C1917',
        textAlign: 'center',
        fontFamily: Typography.primary,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        marginBottom: 8,
        flexWrap: 'wrap',
    },
    titleEmoji: {
        width: 24,
        height: 24,
    },
    subtitle: {
        fontSize: 14,
        fontWeight: '400',
        color: '#78716C',
        textAlign: 'center',
        lineHeight: 20,
        fontFamily: Typography.secondary,
        marginBottom: 32,
        paddingHorizontal: 24,
    },
    linkCard: {
        width: '100%',
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: 16,
        marginBottom: 32,
    },
    linkContainer: {
        backgroundColor: '#F1FAFE',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    linkText: {
        fontSize: 12,
        color: '#0D96D4',
        fontWeight: '400',
        fontFamily: Typography.secondary,
    },
    linkActions: {
        gap: 12,
    },
    linkAction: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        height: 48,
        borderRadius: 12,
        backgroundColor: '#F5F5F4',
    },
    whatsappAction: {
        backgroundColor: '#1FAF38',
    },
    linkActionText: {
        fontSize: 14,
        color: '#1C1917',
        fontWeight: '400',
        fontFamily: Typography.secondary,
    },
    linkActionTextWhite: {
        fontSize: 14,
        color: Colors.white,
        fontWeight: '500',
        fontFamily: Typography.secondary,
    },
    tipsSection: {
        width: '100%',
        alignItems: 'flex-start',
        paddingHorizontal: 8,
    },
    tipsTitle: {
        fontSize: 16,
        fontWeight: '500',
        color: '#1C1917',
        fontFamily: Typography.primary,
        marginBottom: 16,
    },
    tipItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
    },
    tipText: {
        fontSize: 14,
        color: '#1C1917',
        fontWeight: '400',
        fontFamily: Typography.secondary,
    },
    footer: {
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
});
