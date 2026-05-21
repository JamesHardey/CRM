import React, { useMemo, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { FAB } from '../FAB';
import { InviteStaffModal } from './InviteStaffModal';
import { StaffDetailsModal } from './StaffDetailsModal';
import { DeleteConfirmModal } from '../DeleteConfirmModal';
import { useToast } from '../Toast';
import { useAuthStore } from '../../stores/auth.store';
import { useSubscriptionStatus } from '../../hooks/useSubscription';
import {
    useActivateStaff,
    useInviteStaff,
    useInvitations,
    useRemoveStaff,
    useRevokeInvitation,
    useRoles,
    useStaff,
    useSuspendStaff,
    useUpdateStaffRole,
} from '../../hooks/useTeam';
import type { TeamInvitation, TeamStaffMember } from '../../types/team.types';

interface TeamDirectoryTabProps {
    canManageTeam: boolean;
    canInviteStaff: boolean;
    canRemoveTeamMembers: boolean;
    isBusinessOwner: boolean;
}

export const TeamDirectoryTab = ({
    canManageTeam,
    canInviteStaff,
    canRemoveTeamMembers,
    isBusinessOwner,
}: TeamDirectoryTabProps) => {
    const { showToast } = useToast();
    const currentUser = useAuthStore((state) => state.user);
    const { data: rolesData, isLoading: rolesLoading } = useRoles(1, 100, true);
    const { data: staffData, isLoading: staffLoading, refetch: refetchStaff } = useStaff(1, 100, true);
    const { data: invitationsData, isLoading: invitationsLoading } = useInvitations(1, 100, true);
    const { data: subscriptionStatus } = useSubscriptionStatus();

    const inviteStaffMutation = useInviteStaff();
    const removeStaffMutation = useRemoveStaff();
    const suspendStaffMutation = useSuspendStaff();
    const activateStaffMutation = useActivateStaff();
    const updateStaffRoleMutation = useUpdateStaffRole();
    const revokeInvitationMutation = useRevokeInvitation();

    const [isInviteModalVisible, setInviteModalVisible] = useState(false);
    const [selectedStaff, setSelectedStaff] = useState<TeamStaffMember | null>(null);
    const [isDetailsModalVisible, setDetailsModalVisible] = useState(false);
    const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);

    const roles = rolesData?.roles || [];
    const staff = staffData?.staff || [];
    const invitations = invitationsData?.invitations || [];
    const owner = staffData?.owner;
    const isCurrentUserOwner = !!currentUser?.id && owner?.id === currentUser.id;
    const maxFreeStaff = Number(subscriptionStatus?.subscription?.plan?.features?.maxFreeStaff || 0);
    const extraPaidSlots = Number(subscriptionStatus?.subscription?.extraPaidSlots || 0);
    const maxSlots = maxFreeStaff + extraPaidSlots;
    const currentStaffCount = staff.length + invitations.length;
    const isCapacityReached = maxSlots > 0 ? currentStaffCount >= maxSlots : false;
    const isLoading = staffLoading || invitationsLoading || rolesLoading;

    const sortedStaff = useMemo(
        () =>
            [...staff].sort((a, b) => {
                const aName = (a.user?.name || a.user?.email || '').toLowerCase();
                const bName = (b.user?.name || b.user?.email || '').toLowerCase();
                return aName.localeCompare(bName);
            }),
        [staff],
    );

    const handleSendInvite = async ({ email, roleId }: { email: string; roleId: string }) => {
        try {
            await inviteStaffMutation.mutateAsync({ email, roleId });
            setInviteModalVisible(false);
            setTimeout(() => {
                showToast({
                    message: 'Invitation sent successfully.',
                    type: 'success',
                });
            }, 300);
        } catch (error: any) {
            showToast({
                message: error?.response?.data?.message || error?.message || 'Failed to send invitation.',
                type: 'error',
            });
        }
    };

    const handleRemoveStaff = async () => {
        if (!selectedStaff) {
            return;
        }

        if (selectedStaff.userId === currentUser?.id || selectedStaff.user?.id === currentUser?.id) {
            showToast({
                message: 'You can’t remove yourself.',
                type: 'info',
            });
            return;
        }

        try {
            await removeStaffMutation.mutateAsync(selectedStaff.id);
            setDeleteModalVisible(false);
            setDetailsModalVisible(false);
            setSelectedStaff(null);
            showToast({
                message: 'Staff member removed.',
                type: 'success',
            });
        } catch (error: any) {
            showToast({
                message: error?.response?.data?.message || error?.message || 'Failed to remove staff member.',
                type: 'error',
            });
        }
    };

    const handleToggleStaffStatus = async () => {
        if (!selectedStaff) {
            return;
        }

        if (selectedStaff.userId === currentUser?.id || selectedStaff.user?.id === currentUser?.id) {
            showToast({
                message: 'You can’t suspend yourself.',
                type: 'info',
            });
            return;
        }

        try {
            if (selectedStaff.status === 'suspended') {
                await activateStaffMutation.mutateAsync(selectedStaff.id);
                showToast({ message: 'Staff member reactivated.', type: 'success' });
            } else {
                await suspendStaffMutation.mutateAsync(selectedStaff.id);
                showToast({ message: 'Staff member suspended.', type: 'success' });
            }

            await refetchStaff();
            setDetailsModalVisible(false);
            setSelectedStaff(null);
        } catch (error: any) {
            showToast({
                message: error?.response?.data?.message || error?.message || 'Unable to update staff status.',
                type: 'error',
            });
        }
    };

    const handleUpdateStaffRole = async (roleId: string) => {
        if (!selectedStaff) {
            return;
        }

        if (selectedStaff.userId === currentUser?.id || selectedStaff.user?.id === currentUser?.id) {
            showToast({
                message: 'You can’t change your role for yourself.',
                type: 'info',
            });
            return;
        }

        try {
            await updateStaffRoleMutation.mutateAsync({ staffId: selectedStaff.id, roleId });
            showToast({
                message: 'Staff role updated.',
                type: 'success',
            });
            await refetchStaff();
            setDetailsModalVisible(false);
            setSelectedStaff(null);
        } catch (error: any) {
            showToast({
                message: error?.response?.data?.message || error?.message || 'Unable to update staff role.',
                type: 'error',
            });
        }
    };

    const handleRevokeInvitation = async (invitation: TeamInvitation) => {
        try {
            await revokeInvitationMutation.mutateAsync(invitation.id);
            showToast({
                message: 'Invitation revoked.',
                type: 'success',
            });
        } catch (error: any) {
            showToast({
                message: error?.response?.data?.message || error?.message || 'Unable to revoke invitation.',
                type: 'error',
            });
        }
    };

    const openStaffDetails = (item: TeamStaffMember) => {
        setSelectedStaff(item);
        setDetailsModalVisible(true);
    };

    return (
        <View style={styles.container}>
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Business Owner</Text>
                <View style={styles.ownerCard}>
                    <View style={styles.avatar}>
                        <Ionicons name="person" size={20} color="#0D96D4" />
                    </View>
                    <View style={styles.ownerInfo}>
                        <Text style={styles.ownerName}>
                            {owner?.name || 'Business Owner'}{' '}
                            {isCurrentUserOwner ? <Text style={styles.youText}>(You)</Text> : null}
                        </Text>
                        <Text style={styles.ownerEmail}>{owner?.email || 'No owner email available'}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.capacityCard}>
                <View style={styles.capacityHeader}>
                    <View>
                        <Text style={styles.capacityLabel}>Total Seats Capacity</Text>
                        <Text style={styles.capacityValue}>
                            {currentStaffCount}
                            <Text style={styles.capacityDivider}> / {maxSlots || 0}</Text>
                        </Text>
                    </View>
                    <View style={styles.slotPill}>
                        <Text style={styles.slotPillLabel}>Extra Slots</Text>
                        <Text style={styles.slotPillValue}>{extraPaidSlots}</Text>
                    </View>
                </View>

                <View style={styles.progressTrack}>
                    <View
                        style={[
                            styles.progressFill,
                            { width: `${maxSlots > 0 ? Math.min(100, (currentStaffCount / maxSlots) * 100) : 0}%` },
                        ]}
                    />
                </View>

                {isBusinessOwner && (
                    <Text style={styles.capacityNote}>
                        Extra staff slots are reflected here once they are added to your subscription.
                    </Text>
                )}
            </View>

            <View style={styles.staffHeader}>
                <Text style={styles.sectionTitle}>Team Directory</Text>
                {canInviteStaff && (
                    <TouchableOpacity
                        style={[styles.inlineAction, isCapacityReached && styles.inlineActionDisabled]}
                        onPress={() => setInviteModalVisible(true)}
                        disabled={isCapacityReached}
                    >
                        <Text style={[styles.inlineActionText, isCapacityReached && styles.inlineActionTextDisabled]}>
                            {isCapacityReached ? 'Capacity Reached' : 'Invite Staff'}
                        </Text>
                    </TouchableOpacity>
                )}
            </View>

            {invitations.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Pending Invitations</Text>
                    <View style={styles.invitationList}>
                        {invitations.map((invitation) => (
                            <View key={invitation.id} style={styles.invitationCard}>
                                <View style={styles.invitationCopy}>
                                    <Text style={styles.invitationEmail}>{invitation.email}</Text>
                                    <Text style={styles.invitationRole}>
                                        {invitation.role?.name || 'Unassigned role'}
                                    </Text>
                                </View>
                                {isBusinessOwner && (
                                    <TouchableOpacity
                                        onPress={() => handleRevokeInvitation(invitation)}
                                        disabled={revokeInvitationMutation.isPending}
                                        style={styles.revokeButton}
                                    >
                                        <Text style={styles.revokeButtonText}>Revoke</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {isLoading ? (
                <View style={styles.loadingState}>
                    <ActivityIndicator color={Colors.primary} />
                    <Text style={styles.loadingText}>Loading team members...</Text>
                </View>
            ) : sortedStaff.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="people" size={48} color="#E7E5E4" />
                    <Text style={styles.emptyStateText}>No staff members yet</Text>
                    <Text style={styles.emptyStateSubtext}>
                        Invite your team and assign roles from here.
                    </Text>
                </View>
            ) : (
                <FlatList
                    data={sortedStaff}
                    keyExtractor={(item) => item.id}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContent}
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={styles.staffCard}
                            onPress={() => openStaffDetails(item)}
                            activeOpacity={0.8}
                        >
                            <View style={styles.avatar}>
                                <Ionicons name="person" size={20} color="#0D96D4" />
                            </View>
                            <View style={styles.staffInfo}>
                                <View style={styles.staffNameRow}>
                                    <Text style={styles.staffName}>{item.user?.name || 'Unnamed staff'}</Text>
                                    <View
                                        style={[
                                            styles.roleBadge,
                                            item.status === 'suspended' && styles.roleBadgeSuspended,
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.roleBadgeText,
                                                item.status === 'suspended' && styles.roleBadgeTextSuspended,
                                            ]}
                                        >
                                            {item.role?.name || 'No role'}
                                        </Text>
                                    </View>
                                </View>
                                <Text style={styles.staffEmail}>{item.user?.email}</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    )}
                />
            )}

            {canInviteStaff && (
                <FAB onPress={() => setInviteModalVisible(true)} icon="add" style={{ bottom: 32 }} />
            )}

            <InviteStaffModal
                visible={isInviteModalVisible}
                onClose={() => setInviteModalVisible(false)}
                availableRoles={roles}
                onInvite={handleSendInvite}
                loading={inviteStaffMutation.isPending}
            />

            <StaffDetailsModal
                visible={isDetailsModalVisible}
                onClose={() => {
                    setDetailsModalVisible(false);
                    setSelectedStaff(null);
                }}
                staff={selectedStaff}
                currentUserId={currentUser?.id || null}
                roles={roles}
                canManage={canManageTeam}
                canRemove={canRemoveTeamMembers}
                onSaveRole={handleUpdateStaffRole}
                onToggleStatus={handleToggleStaffStatus}
                onRemoveRequest={() => setDeleteModalVisible(true)}
                savingRole={updateStaffRoleMutation.isPending}
                togglingStatus={suspendStaffMutation.isPending || activateStaffMutation.isPending}
            />

            <DeleteConfirmModal
                visible={isDeleteModalVisible}
                onClose={() => setDeleteModalVisible(false)}
                onConfirm={handleRemoveStaff}
                title="Remove staff member"
                message="Are you sure you want to remove this staff member from your business?"
                cancelText="Cancel"
                confirmText="Remove"
                isDeleting={removeStaffMutation.isPending}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 24,
        paddingTop: 24,
        backgroundColor: Colors.white,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        marginBottom: 12,
        textTransform: 'uppercase',
    },
    ownerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
        gap: 12,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F1FAFE',
        alignItems: 'center',
        justifyContent: 'center',
    },
    ownerInfo: {
        flex: 1,
    },
    ownerName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 2,
    },
    youText: {
        color: Colors.textSecondary,
        fontWeight: Typography.weights.medium,
    },
    ownerEmail: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    capacityCard: {
        borderWidth: 1,
        borderColor: '#E5F4FB',
        backgroundColor: '#F8FCFE',
        borderRadius: 20,
        padding: 18,
        marginBottom: 24,
    },
    capacityHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    capacityLabel: {
        fontSize: 11,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        textTransform: 'uppercase',
        marginBottom: 4,
    },
    capacityValue: {
        fontSize: 22,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    capacityDivider: {
        fontSize: 14,
        color: '#94A3B8',
    },
    slotPill: {
        alignItems: 'flex-end',
        gap: 4,
    },
    slotPillLabel: {
        fontSize: 11,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        textTransform: 'uppercase',
    },
    slotPillValue: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: '#0D96D4',
    },
    progressTrack: {
        height: 8,
        borderRadius: 999,
        backgroundColor: '#DCEFF9',
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 999,
        backgroundColor: '#0D96D4',
    },
    capacityNote: {
        marginTop: 14,
        fontSize: 12,
        lineHeight: 18,
        color: Colors.textSecondary,
    },
    staffHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    inlineAction: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: '#0D96D4',
    },
    inlineActionDisabled: {
        backgroundColor: '#E2E8F0',
    },
    inlineActionText: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.white,
    },
    inlineActionTextDisabled: {
        color: '#94A3B8',
    },
    invitationList: {
        gap: 12,
    },
    invitationCard: {
        borderWidth: 1,
        borderColor: '#F1F5F9',
        borderRadius: 16,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    invitationCopy: {
        flex: 1,
    },
    invitationEmail: {
        fontSize: 13,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    invitationRole: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    revokeButton: {
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: '#FEF2F2',
    },
    revokeButtonText: {
        fontSize: 11,
        fontWeight: Typography.weights.bold,
        color: Colors.error,
    },
    loadingState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 48,
        gap: 12,
    },
    loadingText: {
        fontSize: 13,
        color: Colors.textSecondary,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 40,
        gap: 12,
    },
    emptyStateText: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: Typography.weights.bold,
    },
    emptyStateSubtext: {
        fontSize: 13,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
        maxWidth: 240,
    },
    listContent: {
        paddingBottom: 120,
        gap: 12,
    },
    staffCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
        gap: 12,
    },
    staffInfo: {
        flex: 1,
    },
    staffNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 4,
    },
    staffName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    roleBadge: {
        backgroundColor: '#F0F9FF',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
    },
    roleBadgeSuspended: {
        backgroundColor: '#FEF2F2',
    },
    roleBadgeText: {
        fontSize: 10,
        fontWeight: Typography.weights.bold,
        color: '#0D96D4',
    },
    roleBadgeTextSuspended: {
        color: '#B91C1C',
    },
    staffEmail: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
});
