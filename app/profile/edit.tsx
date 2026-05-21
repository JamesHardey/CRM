import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { goBackWithFallback } from '../../src/utils/flow-navigation';
import { useAuthStore } from '../../src/stores/auth.store';

export default function EditProfileScreen() {
    const router = useRouter();
    const user = useAuthStore((state) => state.user);
    const [fullName, setFullName] = useState(user?.name || '');

    const FormInput = ({ label, value, onChangeText, keyboardType = 'default' }: any) => (
        <View style={styles.formGroup}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChangeText}
                keyboardType={keyboardType}
                placeholder={`Enter ${label.toLowerCase()}`}
            />
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Edit Profile" onBack={() => goBackWithFallback(router, '/more')} />

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={styles.pageDescription}>
                    Update your personal profile details here.
                </Text>
                <FormInput label="Full name" value={fullName} onChangeText={setFullName} />

                <PrimaryButton
                    title="Save Changes"
                    onPress={() => goBackWithFallback(router, '/more')}
                    style={styles.saveBtn}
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
    pageDescription: {
        fontSize: 14,
        lineHeight: 22,
        color: Colors.textSecondary,
        marginBottom: 24,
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
    input: {
        height: 52,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 14,
        color: Colors.text,
    },
    saveBtn: {
        marginTop: 8,
    },
});
