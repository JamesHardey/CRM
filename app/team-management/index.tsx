import React, { useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { AppHeader } from '../../src/components/AppHeader';
import { TeamDirectoryTab } from '../../src/components/team-management/TeamDirectoryTab';
import { RolesPermissionTab } from '../../src/components/team-management/RolesPermissionTab';
import { goBackWithFallback } from '../../src/utils/flow-navigation';
import { useMe, usePermissions } from '../../src/hooks/useAuth';
import { useSubscriptionStatus } from '../../src/hooks/useSubscription';
import { Ionicons } from '@expo/vector-icons';

export default function TeamManagementScreen() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState<'directory' | 'roles'>('directory');
    const { data: user, refetch: refetchMe } = useMe();
    const { data: permissions, refetch: refetchPermissions } = usePermissions(!!user);
    const {
        data: subscriptionStatus,
        isLoading: subscriptionLoading,
        refetch: refetchSubscriptionStatus,
    } = useSubscriptionStatus();

    const isBusinessOwner = !!user?.isBusinessOwner;
    const hasMultiUserAccess = !!subscriptionStatus?.subscription?.plan?.features?.hasMultiUserAccess;
    const canViewTeam = isBusinessOwner || !!permissions?.team_management?.view;
    const canManageTeam = isBusinessOwner || !!permissions?.team_management?.edit;
    const canInviteStaff = isBusinessOwner || !!permissions?.team_management?.create;
    const canDeleteRoles = isBusinessOwner;
    const canRemoveTeamMembers = isBusinessOwner;

    useFocusEffect(
        React.useCallback(() => {
            void refetchMe();
            void refetchPermissions();
            void refetchSubscriptionStatus();
            void queryClient.invalidateQueries({ queryKey: ['team'] });

            return undefined;
        }, [queryClient, refetchMe, refetchPermissions, refetchSubscriptionStatus]),
    );

    const emptyState = useMemo(() => {
        if (subscriptionLoading) {
            return {
                title: 'Loading team workspace',
                body: 'Checking your team access and subscription features.',
                variant: 'loading' as const,
            };
        }

        if (!hasMultiUserAccess) {
            return {
                title: 'Team Management',
                body: 'Invite staff, assign roles, and manage access on plans with team access enabled.',
                variant: 'professional_required' as const,
            };
        }

        if (!canViewTeam) {
            return {
                title: 'No Team Access',
                body: 'You do not currently have permission to view team management for this business.',
                variant: 'no_access' as const,
            };
        }

        return null;
    }, [canViewTeam, hasMultiUserAccess, router, subscriptionLoading]);

    if (emptyState) {
        return (
            <SafeAreaView style={styles.container}>
                <AppHeader title="Team Management" onBack={() => goBackWithFallback(router, '/(tabs)/more')} />
                <View style={styles.emptyWrap}>
                    <View style={styles.emptyCard}>
                        <View
                            style={[
                                styles.emptyIconWrap,
                                emptyState.variant === 'professional_required' && styles.emptyIconWrapSky,
                                emptyState.variant === 'no_access' && styles.emptyIconWrapSlate,
                            ]}
                        >
                            <Ionicons
                                name={
                                    emptyState.variant === 'loading'
                                        ? 'hourglass-outline'
                                        : emptyState.variant === 'professional_required'
                                            ? 'people-outline'
                                            : 'lock-closed-outline'
                                }
                                size={28}
                                color={
                                    emptyState.variant === 'professional_required'
                                        ? Colors.primary
                                        : emptyState.variant === 'no_access'
                                            ? '#334155'
                                            : Colors.textSecondary
                                }
                            />
                        </View>
                        <Text style={styles.emptyTitle}>{emptyState.title}</Text>
                        <Text style={styles.emptyBody}>{emptyState.body}</Text>

                        {emptyState.variant === 'professional_required' && (
                            <View style={styles.featurePanel}>
                                <Text style={styles.featurePanelTitle}>Included in team-enabled plans</Text>

                                <View style={styles.featureRow}>
                                    <View style={styles.featureDot} />
                                    <Text style={styles.featureText}>
                                        Invite staff and keep track of seats in one place.
                                    </Text>
                                </View>

                                <View style={styles.featureRow}>
                                    <View style={styles.featureDot} />
                                    <Text style={styles.featureText}>
                                        Create custom roles for orders, invoices, products, inventory, analytics, and more.
                                    </Text>
                                </View>

                                <View style={styles.featureRow}>
                                    <View style={styles.featureDot} />
                                    <Text style={styles.featureText}>
                                        Suspend, reactivate, or remove staff when needed.
                                    </Text>
                                </View>
                            </View>
                        )}

                    </View>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <AppHeader title="Team Management" onBack={() => goBackWithFallback(router, '/(tabs)/more')} />

            <View style={styles.tabsWrapper}>
                <View style={styles.tabsContainer}>
                    <TouchableOpacity 
                        style={[styles.tabButton, activeTab === 'directory' && styles.activeTabButton]}
                        onPress={() => setActiveTab('directory')}
                        activeOpacity={0.8}
                    >
                        <Text style={[styles.tabText, activeTab === 'directory' && styles.activeTabText]}>
                            Team Directory
                        </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                        style={[styles.tabButton, activeTab === 'roles' && styles.activeTabButton]}
                        onPress={() => setActiveTab('roles')}
                        activeOpacity={0.8}
                    >
                        <Text style={[styles.tabText, activeTab === 'roles' && styles.activeTabText]}>
                            Roles & Permission
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.content}>
                {activeTab === 'directory' ? (
                    <TeamDirectoryTab
                        canManageTeam={canManageTeam}
                        canInviteStaff={canInviteStaff}
                        canRemoveTeamMembers={canRemoveTeamMembers}
                        isBusinessOwner={isBusinessOwner}
                    />
                ) : (
                    <RolesPermissionTab
                        canManageRoles={canManageTeam}
                        canDeleteRoles={canDeleteRoles}
                    />
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    tabsWrapper: {
        paddingHorizontal: 24,
        paddingTop: 16,
        paddingBottom: 8,
    },
    tabsContainer: {
        flexDirection: 'row',
        backgroundColor: '#F3F4F6',
        borderRadius: 24,
        padding: 4,
    },
    tabButton: {
        flex: 1,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 20,
    },
    activeTabButton: {
        backgroundColor: Colors.gold,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    tabText: {
        fontSize: 13,
        fontWeight: Typography.weights.medium,
        color: Colors.textSecondary,
    },
    activeTabText: {
        color: Colors.white,
        fontWeight: Typography.weights.bold,
    },
    content: {
        flex: 1,
    },
    emptyWrap: {
        flex: 1,
        paddingHorizontal: 24,
        justifyContent: 'center',
    },
    emptyCard: {
        borderRadius: 28,
        borderWidth: 1,
        borderColor: '#E9EEF5',
        backgroundColor: '#FCFDFE',
        padding: 24,
        gap: 16,
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.04,
        shadowRadius: 24,
        elevation: 4,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    emptyBody: {
        fontSize: 14,
        lineHeight: 22,
        color: Colors.textSecondary,
    },
    emptyIconWrap: {
        width: 60,
        height: 60,
        borderRadius: 18,
        backgroundColor: '#F8FAFC',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 2,
    },
    emptyIconWrapSky: {
        backgroundColor: '#F1F8FC',
    },
    emptyIconWrapSlate: {
        backgroundColor: '#F1F5F9',
    },
    featurePanel: {
        marginTop: 4,
        padding: 18,
        borderRadius: 20,
        backgroundColor: '#F7FAFC',
        borderWidth: 1,
        borderColor: '#E9EEF5',
        gap: 12,
    },
    featurePanelTitle: {
        fontSize: 13,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        textTransform: 'uppercase',
        letterSpacing: 0.2,
    },
    featureRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
    },
    featureDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.primary,
        marginTop: 6,
    },
    featureText: {
        flex: 1,
        fontSize: 13,
        lineHeight: 20,
        color: Colors.textSecondary,
    },
});
