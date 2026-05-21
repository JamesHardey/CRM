import React, { useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    ScrollView,
    TouchableOpacity,
} from 'react-native';
import { BottomSheetModal } from '../BottomSheetModal';
import { PrimaryButton } from '../PrimaryButton';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';
import {
    getTeamPermissionLabel,
    TEAM_PERMISSION_SECTIONS,
    TeamPermissionAction,
    TeamPermissionModule,
    TeamRole,
    TeamRolePayload,
    TeamRolePermissions,
    createEmptyRolePermissions,
    mergeRolePermissions,
} from '../../types/team.types';

interface CreateRoleModalProps {
    visible: boolean;
    onClose: () => void;
    onSave: (payload: TeamRolePayload) => void;
    initialRole?: TeamRole | null;
    loading?: boolean;
    readOnly?: boolean;
}

const applyPermissionDependencies = (
    permissions: TeamRolePermissions,
    module: TeamPermissionModule,
    action: TeamPermissionAction,
    nextValue: boolean,
) => {
    const updatedPermissions: TeamRolePermissions = {
        ...permissions,
        [module]: {
            ...(permissions[module] || {}),
            [action]: nextValue,
        },
    };

    const dependencies: Partial<Record<TeamPermissionModule, TeamPermissionModule[]>> = {
        invoices: ['orders', 'customers', 'products'],
        orders: ['customers', 'products', 'inventory', 'measurements'],
        measurements: ['customers'],
        analytics: ['invoices', 'orders', 'customers'],
    };

    if (nextValue && (action === 'create' || action === 'edit')) {
        (dependencies[module] || []).forEach((dependency) => {
            updatedPermissions[dependency] = {
                ...(updatedPermissions[dependency] || {}),
                view: true,
                ...(module !== 'analytics'
                    ? { create: true, edit: true }
                    : {}),
            };
        });
    }

    if (nextValue && action !== 'view') {
        updatedPermissions[module] = {
            ...(updatedPermissions[module] || {}),
            view: true,
        };
    }

    if (!nextValue && action === 'view') {
        const current = updatedPermissions[module] || {};
        Object.keys(current).forEach((permissionAction) => {
            current[permissionAction as TeamPermissionAction] = false;
        });
        updatedPermissions[module] = current;
    }

    if (module === 'team_management' && action === 'edit') {
        updatedPermissions.team_management = {
            ...(updatedPermissions.team_management || {}),
            edit: nextValue,
            create: nextValue,
            view: true,
        };
    }

    return updatedPermissions;
};

export const CreateRoleModal = ({
    visible,
    onClose,
    onSave,
    initialRole,
    loading = false,
    readOnly = false,
}: CreateRoleModalProps) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [permissions, setPermissions] = useState<TeamRolePermissions>(createEmptyRolePermissions());

    useEffect(() => {
        if (!visible) {
            return;
        }

        setName(initialRole?.name || '');
        setDescription(initialRole?.description || '');
        setPermissions(mergeRolePermissions(initialRole?.permissions));
    }, [initialRole, visible]);

    const modalTitle = useMemo(() => {
        if (readOnly) {
            return initialRole ? `${initialRole.name} Permissions` : 'Role Permissions';
        }

        return initialRole ? 'Edit Role' : 'Create Custom Role';
    }, [initialRole, readOnly]);

    const handleTogglePermission = (module: TeamPermissionModule, action: TeamPermissionAction) => {
        if (readOnly) {
            return;
        }

        setPermissions((prev) => {
            const currentValue = !!prev[module]?.[action];
            return applyPermissionDependencies(prev, module, action, !currentValue);
        });
    };

    const handleSave = () => {
        const payload: TeamRolePayload = {
            name: name.trim(),
            description: description.trim(),
            permissions,
        };

        onSave(payload);
    };

    return (
        <BottomSheetModal visible={visible} onClose={onClose}>
            <View style={styles.header}>
                <Text style={styles.title}>{modalTitle}</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                    <Ionicons name="close" size={24} color={Colors.text} />
                </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {!readOnly && (
                    <>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Role Name</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. Sales Manager"
                                value={name}
                                onChangeText={setName}
                                placeholderTextColor={Colors.textSecondary}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Description <Text style={styles.optional}>(optional)</Text></Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Briefly describe this role"
                                value={description}
                                onChangeText={setDescription}
                                placeholderTextColor={Colors.textSecondary}
                            />
                        </View>
                    </>
                )}

                <Text style={styles.sectionTitle}>Permissions</Text>

                {TEAM_PERMISSION_SECTIONS.map((section) => (
                    <View key={section.module} style={styles.permissionGroup}>
                        <Text style={styles.groupTitle}>{section.label}</Text>
                        <View style={styles.chipsWrap}>
                            {section.actions.map((action) => {
                                const isActive = !!permissions[section.module]?.[action];

                                return (
                                    <TouchableOpacity
                                        key={`${section.module}-${action}`}
                                        style={[
                                            styles.permissionChip,
                                            isActive && styles.permissionChipActive,
                                            readOnly && styles.permissionChipReadOnly,
                                        ]}
                                        onPress={() => handleTogglePermission(section.module, action)}
                                        disabled={readOnly}
                                        activeOpacity={0.8}
                                    >
                                        <Text
                                            style={[
                                                styles.permissionChipText,
                                                isActive && styles.permissionChipTextActive,
                                            ]}
                                        >
                                            {getTeamPermissionLabel(section.module, action)}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>
                ))}

                {!readOnly && (
                    <View style={styles.saveBtnWrapper}>
                        <PrimaryButton
                            title={initialRole ? 'Save Changes' : 'Save Role'}
                            onPress={handleSave}
                            disabled={!name.trim()}
                            loading={loading}
                        />
                    </View>
                )}
            </ScrollView>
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
        flex: 1,
        paddingRight: 12,
    },
    closeBtn: {
        padding: 4,
    },
    scrollContent: {
        padding: 24,
        paddingBottom: 88,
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
    optional: {
        color: Colors.textSecondary,
        fontWeight: Typography.weights.regular,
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
    sectionTitle: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        marginBottom: 20,
    },
    permissionGroup: {
        marginBottom: 20,
    },
    groupTitle: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
        marginBottom: 10,
        textTransform: 'uppercase',
    },
    chipsWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    permissionChip: {
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: '#E7E5E4',
        backgroundColor: Colors.white,
    },
    permissionChipActive: {
        backgroundColor: '#0D96D4',
        borderColor: '#0D96D4',
    },
    permissionChipReadOnly: {
        opacity: 1,
    },
    permissionChipText: {
        fontSize: 12,
        fontWeight: Typography.weights.bold,
        color: Colors.textSecondary,
    },
    permissionChipTextActive: {
        color: Colors.white,
    },
    saveBtnWrapper: {
        marginTop: 12,
    },
});
