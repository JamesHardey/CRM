import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { Ionicons } from '@expo/vector-icons';
import { goBackWithFallback } from '../../src/utils/flow-navigation';

export default function ChangePasswordScreen() {
    const router = useRouter();
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPasswords, setShowPasswords] = useState({ old: false, new: false, confirm: false });

    const PasswordInput = ({ label, value, onChangeText, showKey }: any) => (
        <View style={styles.formGroup}>
            <Text style={styles.label}>{label}</Text>
            <View style={styles.inputWrapper}>
                <TextInput
                    style={styles.input}
                    value={value}
                    onChangeText={onChangeText}
                    secureTextEntry={!showPasswords[showKey as keyof typeof showPasswords]}
                    placeholder={`Enter ${label.toLowerCase()}`}
                />
                <TouchableOpacity
                    style={styles.eyeIcon}
                    onPress={() => setShowPasswords({ ...showPasswords, [showKey]: !showPasswords[showKey as keyof typeof showPasswords] })}
                >
                    <Ionicons
                        name={showPasswords[showKey as keyof typeof showPasswords] ? "eye-off-outline" : "eye-outline"}
                        size={20}
                        color={Colors.textSecondary}
                    />
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Change Password" onBack={() => goBackWithFallback(router, '/more')} />

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <PasswordInput label="Old Password" value={oldPassword} onChangeText={setOldPassword} showKey="old" />
                <PasswordInput label="New Password" value={newPassword} onChangeText={setNewPassword} showKey="new" />
                <PasswordInput label="Confirm New Password" value={confirmPassword} onChangeText={setConfirmPassword} showKey="confirm" />

                <View style={{ height: 40 }} />
                <PrimaryButton
                    title="Update Password"
                    onPress={() => goBackWithFallback(router, '/more')}
                    style={styles.updateBtn}
                    disabled={!oldPassword || !newPassword || newPassword !== confirmPassword}
                />
            </ScrollView>
        </SafeAreaView>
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
    formGroup: {
        marginBottom: 24,
    },
    label: {
        fontSize: 14,
        fontWeight: Typography.weights.medium,
        color: Colors.text,
        marginBottom: 8,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
    },
    input: {
        flex: 1,
        height: 52,
        paddingHorizontal: 16,
        fontSize: 14,
        color: Colors.text,
    },
    eyeIcon: {
        padding: 12,
    },
    updateBtn: {
        marginTop: 20,
    }
});
