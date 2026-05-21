import React, { useMemo, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import type { TeamRole } from '../../types/team.types';

interface TeamRolePickerPanelProps {
    roles: TeamRole[];
    selectedRole: TeamRole | null;
    title?: string;
    onBack: () => void;
    onSelectRole: (role: TeamRole) => void;
}

export const TeamRolePickerPanel = ({
    roles,
    selectedRole,
    title = 'Select Role',
    onBack,
    onSelectRole,
}: TeamRolePickerPanelProps) => {
    const [search, setSearch] = useState('');

    const filteredRoles = useMemo(() => {
        const query = search.trim().toLowerCase();
        const sortedRoles = [...roles].sort((left, right) => left.name.localeCompare(right.name));

        if (!query) {
            return sortedRoles;
        }

        return sortedRoles.filter((role) => {
            const haystack = `${role.name} ${role.description || ''}`.toLowerCase();
            return haystack.includes(query);
        });
    }, [roles, search]);

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={22} color={Colors.text} />
                </TouchableOpacity>
                <Text style={styles.title}>{title}</Text>
                <View style={styles.headerSpacer} />
            </View>

            <View style={styles.searchWrap}>
                <Ionicons name="search-outline" size={18} color={Colors.textSecondary} />
                <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search roles"
                    placeholderTextColor={Colors.textSecondary}
                    style={styles.searchInput}
                    autoCapitalize="none"
                    autoCorrect={false}
                />
            </View>

            {filteredRoles.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="id-card-outline" size={48} color="#D6D3D1" />
                    <Text style={styles.emptyTitle}>
                        {roles.length === 0 ? 'No roles yet' : 'No matching role'}
                    </Text>
                    <Text style={styles.emptyBody}>
                        {roles.length === 0
                            ? 'Create a role first before assigning one to staff.'
                            : 'Try a different search term.'}
                    </Text>
                </View>
            ) : (
                <FlatList
                    data={filteredRoles}
                    keyExtractor={(item) => item.id}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContent}
                    renderItem={({ item }) => {
                        const isSelected = selectedRole?.id === item.id;

                        return (
                            <TouchableOpacity
                                style={[styles.roleCard, isSelected && styles.roleCardSelected]}
                                onPress={() => onSelectRole(item)}
                                activeOpacity={0.85}
                            >
                                <View style={styles.roleCopy}>
                                    <Text style={styles.roleName}>{item.name}</Text>
                                    {item.description ? (
                                        <Text style={styles.roleDescription}>{item.description}</Text>
                                    ) : null}
                                </View>

                                <View style={[styles.radio, isSelected && styles.radioSelected]}>
                                    {isSelected ? <View style={styles.radioInner} /> : null}
                                </View>
                            </TouchableOpacity>
                        );
                    }}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 24,
        paddingBottom: 40,
        minHeight: 460,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        marginBottom: 18,
    },
    backButton: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    headerSpacer: {
        width: 32,
        height: 32,
    },
    searchWrap: {
        height: 48,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#E7E5E4',
        backgroundColor: Colors.white,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 16,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: Colors.text,
    },
    listContent: {
        paddingBottom: 24,
    },
    roleCard: {
        borderWidth: 1,
        borderColor: '#E7E5E4',
        borderRadius: 18,
        paddingHorizontal: 16,
        paddingVertical: 16,
        backgroundColor: Colors.white,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 12,
    },
    roleCardSelected: {
        borderColor: '#B9E6FE',
        backgroundColor: '#F7FCFF',
    },
    roleCopy: {
        flex: 1,
    },
    roleName: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    roleDescription: {
        marginTop: 4,
        fontSize: 12,
        lineHeight: 18,
        color: Colors.textSecondary,
    },
    radio: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: '#D6D3D1',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    radioSelected: {
        borderColor: Colors.gold,
    },
    radioInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: Colors.gold,
    },
    emptyState: {
        minHeight: 300,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
    },
    emptyTitle: {
        marginTop: 16,
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    emptyBody: {
        marginTop: 8,
        fontSize: 13,
        lineHeight: 20,
        color: Colors.textSecondary,
        textAlign: 'center',
    },
});
