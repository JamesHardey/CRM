import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { usePathname, useRouter } from 'expo-router';
import { Typography } from '../theme/typography';
import { getDefaultBackFallback, goBackWithFallback } from '../utils/flow-navigation';

interface AppHeaderProps {
    title?: string;
    rightComponent?: React.ReactNode;
    showEdit?: boolean;
    showDelete?: boolean;
    showMore?: boolean;
    onEdit?: () => void;
    onDelete?: () => void;
    onMore?: () => void;
    onBack?: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
    title,
    rightComponent,
    showEdit,
    showDelete,
    showMore,
    onEdit,
    onDelete,
    onMore,
    onBack
}) => {
    const router = useRouter();
    const pathname = usePathname();
    const fallback = getDefaultBackFallback(pathname);
    const handleBack = onBack || (() => goBackWithFallback(router, fallback));

    return (
        <View style={styles.header}>
            <View style={styles.leftSection}>
                <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.text} />
                </TouchableOpacity>
                {title && <Text style={styles.title} numberOfLines={1}>{title}</Text>}
            </View>
            <View style={styles.rightSection}>
                {showEdit && (
                    <TouchableOpacity onPress={onEdit} style={styles.actionButton}>
                        <Ionicons name="create-outline" size={24} color={Colors.text} />
                    </TouchableOpacity>
                )}
                {showDelete && (
                    <TouchableOpacity onPress={onDelete} style={styles.actionButton}>
                        <Ionicons name="trash-outline" size={24} color={Colors.error} />
                    </TouchableOpacity>
                )}
                {showMore && (
                    <TouchableOpacity onPress={onMore} style={styles.actionButton}>
                        <Ionicons name="ellipsis-vertical" size={24} color={Colors.text} />
                    </TouchableOpacity>
                )}
                {rightComponent}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    header: {
        height: 60,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        backgroundColor: Colors.white,
    },
    leftSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    backButton: {
        padding: 8,
    },
    title: {
        fontSize: 18,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
    },
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    actionButton: {
        padding: 8,
    }
});
