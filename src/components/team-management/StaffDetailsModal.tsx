import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { BottomSheetModal } from '../BottomSheetModal';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton } from '../PrimaryButton';
import { useToast } from '../Toast';
import type { TeamRole, TeamStaffMember } from '../../types/team.types';
import { TeamRolePickerPanel } from './TeamRolePickerPanel';

interface StaffDetailsModalProps {
    visible: boolean;
    onClose: () => void;
    staff: TeamStaffMember | null;
    currentUserId?: string | null;
    roles: TeamRole[];
    canManage: boolean;
    canRemove: boolean;
    onSaveRole: (roleId: string) => void;
    onToggleStatus: () => void;
    onRemoveRequest: () => void;
    savingRole?: boolean;
    togglingStatus?: boolean;
}

export const StaffDetailsModal = ({
    visible,
    onClose,
    staff,
    currentUserId,
    roles,
    canManage,
    canRemove,
    onSaveRole,
    onToggleStatus,
    onRemoveRequest,
    savingRole = false,
    togglingStatus = false,
}: StaffDetailsModalProps) => {
    const { showToast } = useToast();
    const [selectedRole, setSelectedRole] = useState<TeamRole | null>(null);
    const [isRolePickerVisible, setRolePickerVisible] = useState(false);

    useEffect(() => {
        if (!staff) {
            setSelectedRole(null);
            return;
        }

        const currentRole = roles.find((role) => role.id === staff.roleId) || null;
        setSelectedRole(currentRole);
    }, [roles, staff]);

    const isSuspended = staff?.status === 'suspended';
    const isCurrentUser = !!currentUserId && (
        staff?.userId === currentUserId || staff?.user?.id === currentUserId
    );

    const handleOpenRolePicker = () => {
        if (!canManage || isCurrentUser) {
            return;
        }

        if (roles.length === 0) {
            showToast({
                message: 'Create a role first before changing staff roles.',
                type: 'info',
            });
            return;
        }

        setRolePickerVisible(true);
    };

    const hasRoleChanged = useMemo(() => {
        if (!staff) {
            return false;
        }

        return selectedRole?.id !== (staff.roleId || null);
    }, [selectedRole?.id, staff]);

    if (!staff) {
        return null;
    }

    return (
        <BottomSheetModal visible={visible} onClose={onClose}>
            {isRolePickerVisible ? (
                <TeamRolePickerPanel
                    title="Select Role"
                    roles={roles}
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
                    <Text style={styles.title}>Staff Details</Text>
                    <View style={styles.headerRight}>
                        {canRemove && !isCurrentUser && (
                            <TouchableOpacity onPress={onRemoveRequest} style={styles.removeBtn}>
                                <Ionicons name="trash-outline" size={20} color={Colors.error} />
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={24} color={Colors.text} />
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.content}>
                    <View style={styles.identityCard}>
                        <View style={styles.avatar}>
                            <Ionicons name="person" size={18} color="#0D96D4" />
                        </View>
                        <View style={styles.identityCopy}>
                            <Text style={styles.staffName}>{staff.user?.name || 'Pending invite'}</Text>
                            <Text style={styles.staffEmail}>{staff.user?.email || 'No email available'}</Text>
                        </View>
                        <View style={[styles.statusBadge, isSuspended && styles.statusBadgeSuspended]}>
                            <Text style={[styles.statusText, isSuspended && styles.statusTextSuspended]}>
                                {isSuspended ? 'Suspended' : 'Active'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Role</Text>
                        {isCurrentUser ? (
                            <View style={[styles.fakeInput, styles.fakeInputDisabled]}>
                                <Text style={styles.inputText}>{selectedRole?.name || 'No role assigned'}</Text>
                            </View>
                        ) : (
                            <TouchableOpacity
                                style={[styles.fakeInput, !canManage && styles.fakeInputDisabled]}
                                onPress={handleOpenRolePicker}
                                activeOpacity={0.8}
                                disabled={!canManage}
                            >
                                <Text style={styles.inputText}>{selectedRole?.name || 'No role assigned'}</Text>
                                {canManage ? (
                                    <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                                ) : null}
                            </TouchableOpacity>
                        )}
                    </View>

                    <View style={styles.actions}>
                        {canManage && !isCurrentUser && (
                            <PrimaryButton
                                title={hasRoleChanged ? 'Save Role Changes' : isSuspended ? 'Reactivate Staff' : 'Suspend Staff'}
                                onPress={hasRoleChanged && selectedRole ? () => onSaveRole(selectedRole.id) : onToggleStatus}
                                loading={hasRoleChanged ? savingRole : togglingStatus}
                                style={[
                                    hasRoleChanged
                                        ? styles.primaryAction
                                        : isSuspended
                                            ? styles.activateAction
                                            : styles.suspendAction,
                                ]}
                            />
                        )}
                        {isCurrentUser && (
                            <Text style={styles.helperText}>
                                You can’t suspend, remove, or change your role for yourself.
                            </Text>
                        )}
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
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    removeBtn: {
        padding: 4,
    },
    closeBtn: {
        padding: 4,
    },
    content: {
        padding: 24,
        paddingBottom: 60,
    },
    identityCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#EEF2F6',
        borderRadius: 16,
        padding: 16,
        marginBottom: 24,
        gap: 12,
        backgroundColor: Colors.white,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F1FAFE',
        alignItems: 'center',
        justifyContent: 'center',
    },
    identityCopy: {
        flex: 1,
    },
    staffName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 2,
    },
    staffEmail: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: '#ECFDF5',
    },
    statusBadgeSuspended: {
        backgroundColor: '#FEF2F2',
    },
    statusText: {
        fontSize: 11,
        fontWeight: Typography.weights.bold,
        color: '#047857',
    },
    statusTextSuspended: {
        color: '#B91C1C',
    },
    inputGroup: {
        marginBottom: 24,
    },
    label: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 8,
    },
    fakeInput: {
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
    fakeInputDisabled: {
        backgroundColor: '#FAFAF9',
    },
    inputText: {
        fontSize: 14,
        color: Colors.text,
    },
    actions: {
        gap: 12,
    },
    helperText: {
        fontSize: 13,
        lineHeight: 20,
        color: Colors.textSecondary,
    },
    primaryAction: {
        backgroundColor: Colors.primary,
    },
    suspendAction: {
        backgroundColor: '#111827',
    },
    activateAction: {
        backgroundColor: '#059669',
    },
});
