import React, { useCallback } from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '@context/AuthContext';
import { useSessionTimer } from '@hooks/useSessionTimer';

const SessionScreen: React.FC = () => {
  const { session, logout } = useAuth();

  const startedAt = session?.startedAt ?? null;
  const { formatted } = useSessionTimer({
    startedAt,
    isActive: !!session,
  });

  const handleLogout = useCallback(async () => {
    await logout();
  }, [logout]);

  if (!session) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <Text style={styles.title}>No active session</Text>
          <Text style={styles.subtitle}>
            Your session has ended. Please go back and log in again.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const startTime = new Date(session.startedAt).toLocaleTimeString();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Session Active</Text>
        <Text style={styles.subtitle}>You are logged in as</Text>
        <Text style={styles.email}>{session.email}</Text>

        <View style={styles.infoCard}>
          <View style={styles.row}>
            <Text style={styles.label}>Session start:</Text>
            <Text style={styles.value}>{startTime}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Duration:</Text>
            <Text style={styles.duration}>{formatted}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#020617',
  },
  container: {
    flex: 1,
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#e5e7eb',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 4,
  },
  email: {
    fontSize: 16,
    color: '#f9fafb',
    fontWeight: '600',
    marginBottom: 24,
  },
  infoCard: {
    backgroundColor: '#020617',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 24,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  label: {
    color: '#9ca3af',
  },
  value: {
    color: '#e5e7eb',
    fontWeight: '500',
  },
  duration: {
    color: '#22c55e',
    fontWeight: '700',
    fontSize: 18,
  },
  logoutButton: {
    marginTop: 'auto',
    backgroundColor: '#ef4444',
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
  },
  logoutText: {
    color: '#f9fafb',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default SessionScreen;

