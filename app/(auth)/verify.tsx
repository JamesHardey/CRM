import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, Keyboard, TouchableWithoutFeedback, TouchableOpacity, StatusBar, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { OTPInput } from '../../src/components/OTPInput';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useToast } from '../../src/components/Toast';
import { useAuth } from '../../src/hooks/useAuth';
import { useEffect } from 'react';
import axios from 'axios';


export default function VerifyScreen() {
    const router = useRouter();
    const { email: emailParam, resent } = useLocalSearchParams<{ email: string; resent?: string }>();
    const { showToast } = useToast();
    const { verifyOtpMutation, resendOtpMutation } = useAuth();
    
    const [otpValue, setOtpValue] = useState('');
    const [isVerified, setIsVerified] = useState(false);
    const [timer, setTimer] = useState(resent === 'true' ? 60 : 0);

    useEffect(() => {
      let interval: ReturnType<typeof setInterval>;
      if (timer > 0) {
        interval = setInterval(() => {
          setTimer((prev) => prev - 1);
        }, 1000);
      }
      return () => {
        if (interval) clearInterval(interval);
      };
    }, [timer]);

    const handleVerify = async () => {
        if (!emailParam) {
          showToast({ message: 'Email is missing.', type: 'error' });
          return;
        }

        try {
            await verifyOtpMutation.mutateAsync({
                email: emailParam,
                otp: otpValue,
            });

            setIsVerified(true);
            showToast({
                message: 'Email address Verified!',
                type: 'success'
            });
            setTimeout(() => {
              router.replace('/welcome');
            }, 600);
        } catch (error) {
            let errorMessage = "Invalid verification code. Please try again.";
            if (axios.isAxiosError(error)) {
              errorMessage = error.response?.data?.message || errorMessage;
            }
            showToast({
                message: errorMessage,
                type: 'error'
            });
        }
    };

    const handleResend = async () => {
        if (!emailParam || timer > 0 || resendOtpMutation.isPending) return;

        try {
          await resendOtpMutation.mutateAsync(emailParam);
          showToast({
              message: 'A new code has been sent to your email.',
              type: 'info'
          });
          setTimer(60);
        } catch (error) {
          let errorMessage = "Failed to resend code.";
          if (axios.isAxiosError(error)) {
            errorMessage = error.response?.data?.message || errorMessage;
          }
          showToast({
              message: errorMessage,
              type: 'error'
          });
        }
    };



    return (
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <SafeAreaView style={styles.container}>
          <StatusBar barStyle="dark-content" />

          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.canGoBack() ? router.back() : router.replace('/register')}
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.content}
            enabled={Platform.OS !== 'web'}
          >
            <View style={styles.topSection}>
              <View style={styles.illustrationContainer}>
                <Image
                  source={require("../../assets/images/otp.png")}
                  style={styles.illustration}
                  resizeMode="contain"
                />
              </View>

              <Text style={styles.title}>Verify Your Email Address</Text>
              <Text style={styles.subtitle}>
                Kindly enter the 6digit verification code sent to{"\n"}
                <Text style={styles.email}>{emailParam || 'your email'}</Text>
              </Text>

              <View style={styles.otpWrapper}>
                <OTPInput
                  value={otpValue}
                  onComplete={(code) => setOtpValue(code)}
                />
              </View>

              <View style={styles.resendSection}>
                <Text style={styles.resendText}>DIDN'T GET A CODE?</Text>
                <TouchableOpacity
                  onPress={handleResend}
                  style={[styles.resendLinkContainer, (timer > 0 || resendOtpMutation.isPending) && { opacity: 0.5 }]}
                  disabled={timer > 0 || resendOtpMutation.isPending}
                >
                  <Text style={styles.resendLink}>
                    {resendOtpMutation.isPending ? "Sending..." : timer > 0 ? `Resend in ${timer}s` : "Request a new code"}
                  </Text>
                  {timer === 0 && !resendOtpMutation.isPending && (
                    <>
                      <View style={{ width: 8 }} />
                      <View style={styles.triangle} />
                    </>
                  )}
                </TouchableOpacity>
              </View>

            </View>

            <View style={styles.bottomSection}>
              <PrimaryButton
                title={verifyOtpMutation.isPending || isVerified ? "" : "Verify"}
                onPress={handleVerify}
                disabled={(otpValue.length !== 6 || verifyOtpMutation.isPending || isVerified) && !isVerified}
                style={isVerified ? { backgroundColor: '#0D96D4' } : undefined}
              >
                {(verifyOtpMutation.isPending || isVerified) && <ActivityIndicator color={Colors.white} />}
              </PrimaryButton>
            </View>
          </KeyboardAvoidingView>
          {(verifyOtpMutation.isPending || isVerified) && <View style={styles.overlay} pointerEvents="none" />}
        </SafeAreaView>
      </TouchableWithoutFeedback>
    );
}


const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    header: {
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'ios' ? 0 : 20,
        height: 56,
        justifyContent: 'center',
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
    },
    content: {
        flex: 1,
        paddingHorizontal: 24,
        justifyContent: 'space-between',
    },
    topSection: {
        alignItems: 'flex-start',
        paddingTop: 10,
    },
    illustrationContainer: {
        width: 100,
        height: 100,
        marginBottom: 32,
        alignItems: 'flex-start',
    },
    illustration: {
        width: 100,
        height: 100,
        resizeMode: 'contain',
        marginLeft: -10,
    },
    title: {
        fontSize: 22,
        fontWeight: '500',
        color: '#1C1917',
        marginBottom: 12,
        fontFamily: Typography.primary, 
        textAlign: 'left',
    },
    subtitle: {
        fontSize: 14,
        color: '#78716C',
        textAlign: 'left',
        lineHeight: 20,
        fontFamily: Typography.secondary,
        marginBottom: 40,
        width: '100%',
    },
    email: {
        fontWeight: '500',
        color: '#1C1917',
        fontFamily: Typography.secondary,
    },
    otpWrapper: {
        width: '100%',
        marginVertical: 40,
        alignItems: 'flex-start',
    },
    resendSection: {
        alignItems: 'flex-start',
        marginBottom: 32,
        width: '100%',
    },
    resendText: {
        fontSize: 14,
        color: '#78716C',
        fontWeight: '400',
        fontFamily: Typography.secondary,
        marginBottom: 12,
    },
    resendLinkContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    resendLink: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: '600',
        fontFamily: Typography.secondary,
    },
    triangle: {
        width: 0,
        height: 0,
        backgroundColor: 'transparent',
        borderStyle: 'solid',
        borderLeftWidth: 5,
        borderRightWidth: 0,
        borderBottomWidth: 5,
        borderTopWidth: 5,
        borderLeftColor: '#0D96D4',
        borderRightColor: 'transparent',
        borderBottomColor: 'transparent',
        borderTopColor: 'transparent',
    },
    bottomSection: {
        paddingBottom: Platform.OS === 'ios' ? 20 : 30,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.15)',
        zIndex: 1,
    },
});
