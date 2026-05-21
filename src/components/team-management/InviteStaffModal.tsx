import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { BottomSheetModal } from '../BottomSheetModal';
import { PrimaryButton } from '../PrimaryButton';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';
import { useToast } from '../Toast';
import type { TeamRole } from '../../types/team.types';
import { TeamRolePickerPanel } from './TeamRolePickerPanel';

interface InviteStaffModalProps {
    visible: boolean;
    onClose: () => void;
    availableRoles: TeamRole[];
    onInvite: (payload: { email: string; roleId: string }) => void;
    loading?: boolean;
}

export const InviteStaffModal = ({
    visible,
    onClose,
    availableRoles,
    onInvite,
    loading = false,
}: InviteStaffModalProps) => {
    const { showToast } = useToast();
    const [email, setEmail] = useState('');
    const [selectedRole, setSelectedRole] = useState<TeamRole | null>(null);
    const [isRolePickerVisible, setRolePickerVisible] = useState(false);

    const handleOpenRolePicker = () => {
        if (availableRoles.length === 0) {
            showToast({
                message: 'Create a role first before inviting staff.',
                type: 'info',
            });
            return;
        }

        setRolePickerVisible(true);
    };

    const handleSendInvite = () => {
        if (!selectedRole) {
            return;
        }

        onInvite({ email: email.trim(), roleId: selectedRole.id });
        setEmail('');
        setSelectedRole(null);
    };

    return (
        <BottomSheetModal visible={visible} onClose={onClose}>
            {isRolePickerVisible ? (
                <TeamRolePickerPanel
                    title="Select Role"
                    roles={availableRoles}
                    selectedRole={selectedRole}
                    onBack={() => setRolePickerVisible(false)}
                    onSelectRole={(role) => {
                        setSelectedRole(role);
                        setRolePickerVisible(false);
                    }}
                />
            ) : (
                <>
                <View style={styles.header}>
                    <Text style={styles.title}>Invite Staff</Text>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                        <Ionicons name="close" size={24} color={Colors.text} />
                    </TouchableOpacity>
                </View>

                <View style={styles.content}>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Role</Text>
                        <TouchableOpacity 
                            style={[
                                styles.selectInput,
                                availableRoles.length === 0 && styles.selectInputDisabled,
                            ]} 
                            onPress={handleOpenRolePicker}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.inputText, !selectedRole && styles.placeholderText]}>
                                {selectedRole
                                    ? selectedRole.name
                                    : availableRoles.length === 0
                                        ? "Create a role first"
                                        : "Select role"}
                            </Text>
                            <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                        </TouchableOpacity>
                        {availableRoles.length === 0 && (
                            <Text style={styles.helperText}>
                                Go to Roles & Permission to create a role before inviting staff.
                            </Text>
                        )}
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Email Address</Text>
                        <TextInput 
                            style={styles.input} 
                            placeholder="Enter email address"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            placeholderTextColor={Colors.textSecondary}
                        />
                    </View>

                    <View style={styles.saveBtnWrapper}>
                        <PrimaryButton 
                            title="Send Invite" 
                            onPress={handleSendInvite} 
                            disabled={!email.trim() || !selectedRole}
                            loading={loading}
                        />
                    </View>
                </View>
                </>
            )}
        </BottomSheetModal>
    );
};

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    title: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    closeBtn: {
        padding: 4,
    },
    content: {
        padding: 24,
        paddingBottom: 60,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 8,
    },
    input: {
        height: 48,
        borderWidth: 1,
        borderColor: '#E7E5E4',
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 14,
        color: Colors.text,
        backgroundColor: Colors.white,
    },
    selectInput: {
        height: 48,
        borderWidth: 1,
        borderColor: '#E7E5E4',
        borderRadius: 12,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.white,
    },
    selectInputDisabled: {
        backgroundColor: '#FAFAF9',
    },
    inputText: {
        fontSize: 14,
        color: Colors.text,
    },
    placeholderText: {
        color: Colors.textSecondary,
    },
    helperText: {
        marginTop: 8,
        fontSize: 12,
        lineHeight: 18,
        color: Colors.textSecondary,
    },
    saveBtnWrapper: {
        marginTop: 16,
    },
});
