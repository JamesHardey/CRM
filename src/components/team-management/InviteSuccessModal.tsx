import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton } from '../PrimaryButton';

export const InviteSuccessModal = ({ visible, onClose, onAddAnother }: any) => {
    return (
        <Modal visible={visible} transparent animationType="fade">
            <View style={styles.overlay}>
                <View style={styles.card}>
                    <View style={styles.iconContainer}>
                        <View style={styles.iconBg}>
                            <Ionicons name="checkmark" size={28} color={Colors.white} />
                        </View>
                        <Text style={styles.confetti1}>🎉</Text>
                        <Text style={styles.confetti2}>✨</Text>
                    </View>
                    
                    <Text style={styles.title}>Invite Sent!</Text>
                    
                    <View style={styles.actions}>
                        <PrimaryButton 
                            title="Add another staff" 
                            onPress={onAddAnother} 
                        />
                        <TouchableOpacity style={styles.doneBtn} onPress={onClose} activeOpacity={0.8}>
                            <Text style={styles.doneBtnText}>Done</Text>
                        </TouchableOpacity>
                    </View>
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
    actions: {
        width: '100%',
        gap: 12,
    },
    doneBtn: {
        width: '100%',
        height: 48,
        borderRadius: 24,
        backgroundColor: '#F1FAFE',
        justifyContent: 'center',
        alignItems: 'center',
    },
    doneBtnText: {
        fontSize: 14,
        fontWeight: Typography.weights.bold,
        color: '#0D96D4',
    },
});
