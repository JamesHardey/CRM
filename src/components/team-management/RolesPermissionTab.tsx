import React, { useMemo, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
} from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton } from '../PrimaryButton';
import { FAB } from '../FAB';
import { CreateRoleModal } from './CreateRoleModal';
import { DeleteConfirmModal } from '../DeleteConfirmModal';
import { useToast } from '../Toast';
import { useAuthStore } from '../../stores/auth.store';
import {
    useCreateRole,
    useDeleteRole,
    useRoles,
    useStaff,
    useUpdateRole,
} from '../../hooks/useTeam';
import { TeamRole, TeamRolePayload } from '../../types/team.types';

interface RolesPermissionTabProps {
    canManageRoles: boolean;
    canDeleteRoles: boolean;
}

export const RolesPermissionTab = ({
    canManageRoles,
    canDeleteRoles,
}: RolesPermissionTabProps) => {
    const { showToast } = useToast();
    const currentUser = useAuthStore((state) => state.user);
    const { data: rolesData, isLoading } = useRoles(1, 100, true);
    const { data: staffData } = useStaff(1, 100, true);
    const createRoleMutation = useCreateRole();
    const updateRoleMutation = useUpdateRole();
    const deleteRoleMutation = useDeleteRole();

    const [isRoleModalVisible, setRoleModalVisible] = useState(false);
    const [editingRole, setEditingRole] = useState<TeamRole | null>(null);
    const [viewingRole, setViewingRole] = useState<TeamRole | null>(null);
    const [roleToDelete, setRoleToDelete] = useState<TeamRole | null>(null);

    const roles = rolesData?.roles || [];
    const currentStaffRoleId = useMemo(() => {
        if (!currentUser?.id) {
            return null;
        }

        return (
            staffData?.staff?.find(
                (staffMember) =>
                    staffMember.userId === currentUser.id ||
                    staffMember.user?.id === currentUser.id,
            )?.roleId || null
        );
    }, [currentUser?.id, staffData?.staff]);
    const sortedRoles = useMemo(
        () => [...roles].sort((a, b) => a.name.localeCompare(b.name)),
        [roles],
    );

    const handleCreateOrUpdateRole = async (payload: TeamRolePayload) => {
        try {
            if (editingRole) {
                await updateRoleMutation.mutateAsync({
                    roleId: editingRole.id,
                    payload,
                });
                showToast({ message: 'Role updated successfully.', type: 'success' });
            } else {
                await createRoleMutation.mutateAsync(payload);
                showToast({ message: 'Role created successfully.', type: 'success' });
            }

            setEditingRole(null);
            setRoleModalVisible(false);
        } catch (error: any) {
            showToast({
                message: error?.response?.data?.message || error?.message || 'Unable to save role.',
                type: 'error',
            });
        }
    };

    const handleDeleteRole = async () => {
        if (!roleToDelete) {
            return;
        }

        try {
            await deleteRoleMutation.mutateAsync(roleToDelete.id);
            showToast({ message: 'Role deleted successfully.', type: 'success' });
            setRoleToDelete(null);
        } catch (error: any) {
            showToast({
                message: error?.response?.data?.message || error?.message || 'Unable to delete role.',
                type: 'error',
            });
        }
    };

    const openCreateRole = () => {
        setEditingRole(null);
        setRoleModalVisible(true);
    };

    if (isLoading) {
        return (
            <View style={styles.loadingState}>
                <ActivityIndicator color={Colors.primary} />
                <Text style={styles.loadingText}>Loading roles...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {sortedRoles.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="id-card-outline" size={64} color="#D6D3D1" />
                    <Text style={styles.emptyTitle}>Role Builder</Text>
                    <Text style={styles.emptySubtitle}>
                        Customize precise permissions for what your staff members can see and do.
                    </Text>
                    {canManageRoles ? (
                        <View style={styles.createBtnWrapper}>
                            <PrimaryButton
                                title="Create Custom Role"
                                onPress={openCreateRole}
                            />
                        </View>
                    ) : (
                        <Text style={styles.readOnlyNote}>
                            You can view assigned roles here, but only team managers can create or edit them.
                        </Text>
                    )}
                </View>
            ) : (
                <View style={styles.listContainer}>
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                        {sortedRoles.map((role) => {
                            const enabledCount = Object.values(role.permissions || {}).reduce((count, modulePermissions: any) => {
                                return count + Object.values(modulePermissions || {}).filter(Boolean).length;
                            }, 0);
                            const isOwnAssignedRole = !!currentStaffRoleId && role.id === currentStaffRoleId;

                            return (
                                <TouchableOpacity
                                    key={role.id}
                                    style={styles.roleCard}
                                    onPress={() => setViewingRole(role)}
                                    activeOpacity={0.85}
                                >
                                    <View style={styles.roleCardCopy}>
                                        <Text style={styles.roleName}>{role.name}</Text>
                                        <Text style={styles.roleMeta}>
                                            {enabledCount} active permission{enabledCount === 1 ? '' : 's'}
                                        </Text>
                                    </View>

                                    <View style={styles.roleCardActions}>
                                        {canManageRoles && !isOwnAssignedRole && (
                                            <TouchableOpacity
                                                style={styles.iconButton}
                                                onPress={() => {
                                                    setEditingRole(role);
                                                    setRoleModalVisible(true);
                                                }}
                                            >
                                                <Ionicons name="create-outline" size={18} color={Colors.text} />
                                            </TouchableOpacity>
                                        )}
                                        {isOwnAssignedRole ? (
                                            <View style={styles.lockPill}>
                                                <Text style={styles.lockPillText}>Your role</Text>
                                            </View>
                                        ) : null}
                                        {canDeleteRoles && (
                                            <TouchableOpacity
                                                style={styles.iconButton}
                                                onPress={() => setRoleToDelete(role)}
                                            >
                                                <Ionicons name="trash-outline" size={18} color={Colors.error} />
                                            </TouchableOpacity>
                                        )}
                                        <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>

                    {canManageRoles && (
                        <FAB onPress={openCreateRole} icon="add" style={{ bottom: 32 }} />
                    )}
                </View>
            )}

            <CreateRoleModal
                visible={isRoleModalVisible}
                onClose={() => {
                    setRoleModalVisible(false);
                    setEditingRole(null);
                }}
                onSave={handleCreateOrUpdateRole}
                initialRole={editingRole}
                loading={createRoleMutation.isPending || updateRoleMutation.isPending}
            />

            <CreateRoleModal
                visible={!!viewingRole}
                onClose={() => setViewingRole(null)}
                onSave={() => undefined}
                initialRole={viewingRole}
                readOnly
            />

            <DeleteConfirmModal
                visible={!!roleToDelete}
                onClose={() => setRoleToDelete(null)}
                onConfirm={handleDeleteRole}
                title="Delete role"
                message="Are you sure you want to delete this custom role?"
                confirmText="Delete"
                isDeleting={deleteRoleMutation.isPending}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    loadingState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
    },
    loadingText: {
        fontSize: 13,
        color: Colors.textSecondary,
    },
    emptyState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        paddingTop: 40,
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginTop: 16,
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 32,
    },
    readOnlyNote: {
        fontSize: 13,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
    },
    createBtnWrapper: {
        width: '100%',
        maxWidth: 240,
    },
    listContainer: {
        flex: 1,
    },
    scrollContent: {
        padding: 24,
        paddingBottom: 120,
        gap: 12,
    },
    roleCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
        gap: 12,
    },
    roleCardCopy: {
        flex: 1,
    },
    roleName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 4,
    },
    roleMeta: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    roleCardActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    iconButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F8FAFC',
    },
    lockPill: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    lockPillText: {
        fontSize: 11,
        color: Colors.textSecondary,
        fontWeight: Typography.weights.bold,
    },
});
