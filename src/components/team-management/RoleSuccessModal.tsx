import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';

export const RoleSuccessModal = ({ visible, onClose }: any) => {
    return (
        <Modal visible={visible} transparent animationType="fade">
            <View style={styles.overlay}>
                <View style={styles.card}>
                    <View style={styles.iconContainer}>
                        <View style={styles.iconBg}>
                            <Ionicons name="checkmark" size={28} color={Colors.white} />
                        </View>
                        {/* Confetti decoration mock */}
                        <Text style={styles.confetti1}>🎉</Text>
                        <Text style={styles.confetti2}>✨</Text>
                    </View>
                    
                    <Text style={styles.title}>Custom Role Created successfully! 🎊</Text>
                    
                    <TouchableOpacity style={styles.button} onPress={onClose} activeOpacity={0.8}>
                        <Text style={styles.buttonText}>Done</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    card: {
        width: '100%',
        maxWidth: 320,
        backgroundColor: Colors.white,
        borderRadius: 24,
        padding: 32,
        alignItems: 'center',
    },
    iconContainer: {
        width: 80,
        height: 80,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
        position: 'relative',
    },
    iconBg: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#10B981', // green success
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
    },
    confetti1: {
        position: 'absolute',
        top: 0,
        left: 0,
        fontSize: 16,
    },
    confetti2: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        fontSize: 16,
    },
    title: {
        fontSize: 16,
        fontWeight: Typography.weights.bold,
        color: Colors.text,
        textAlign: 'center',
        marginBottom: 32,
    },
    button: {
        width: '100%',
        height: 48,
        borderRadius: 24,
        backgroundColor: '#F1FAFE', // Light blue background matching design
        justifyContent: 'center',
        alignItems: 'center',
    },
    buttonText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: '#0D96D4',
    },
});
