import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';
import { useAuth } from '@context/AuthContext';
import { sendOtpEmail } from '@services/emailService';

type Props = NativeStackScreenProps<RootStackParamList, 'Otp'>;

const OtpScreen: React.FC<Props> = ({ route, navigation }) => {
  const { email, otp: initialOtp } = route.params;
  const { validateOtp, generateOtp, getOtpRemainingMs } = useAuth();
  const [otp, setOtp] = useState('');
  const [demoOtp, setDemoOtp] = useState<string | null>(initialOtp ?? null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const remainingMs = getOtpRemainingMs(email);

  useEffect(() => {
    if (!remainingMs) {
      setStatusMessage('OTP expired. Please resend.');
    }
  }, [remainingMs]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleValidate = useCallback(async () => {
    if (otp.length !== 6) {
      setStatusMessage('Please enter the 6-digit OTP.');
      return;
    }
    setSubmitting(true);
    const result = await validateOtp(email, otp);
    setSubmitting(false);

    if (result.status === 'valid') {
      setStatusMessage(null);
      navigation.replace('Session');
      return;
    }

    switch (result.status) {
      case 'expired':
        setStatusMessage('OTP has expired. Please resend a new OTP.');
        break;
      case 'incorrect':
        setStatusMessage('Incorrect OTP. Please try again.');
        break;
      case 'max_attempts':
        setStatusMessage('Maximum attempts reached. Please request a new OTP.');
        break;
      default:
        setStatusMessage('OTP validation failed.');
    }
  }, [otp, email, validateOtp, navigation]);

  const handleResend = useCallback(async () => {
    try {
      const { code } = await generateOtp(email);
      const sent = await sendOtpEmail(email, code);
      setDemoOtp(sent ? null : code);
      setOtp('');
      setStatusMessage(sent ? 'A new OTP has been sent to your email.' : 'A new OTP is shown below (EmailJS not configured).');
      setResendCooldown(5);
    } catch (e) {
      setStatusMessage(
        e instanceof Error ? e.message : 'Failed to resend OTP. Try again.'
      );
    }
  }, [email, generateOtp]);

  const formattedCountdown = useMemo(() => {
    const seconds = Math.floor(remainingMs / 1000);
    const s = Math.max(0, seconds);
    const mm = Math.floor(s / 60)
      .toString()
      .padStart(2, '0');
    const ss = (s % 60).toString().padStart(2, '0');
    return `${mm}:${ss}`;
  }, [remainingMs]);

  const confirmBack = useCallback(() => {
    Alert.alert(
      'Cancel login?',
      'Going back will cancel the login flow.',
      [
        { text: 'Stay', style: 'cancel' },
        { text: 'Go back', style: 'destructive', onPress: () => navigation.goBack() },
      ]
    );
  }, [navigation]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Enter OTP</Text>
        <Text style={styles.subtitle}>
          We sent a 6-digit code to{'\n'}
          <Text style={styles.email}>{email}</Text>
        </Text>

        {demoOtp ? (
          <View style={styles.demoOtpBox}>
            <Text style={styles.demoOtpLabel}>EmailJS not configured – use this OTP:</Text>
            <Text style={styles.demoOtpCode}>{demoOtp}</Text>
          </View>
        ) : null}

        <TextInput
          style={styles.otpInput}
          value={otp}
          onChangeText={text => setOtp(text.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
          maxLength={6}
          autoFocus
        />

        <Text style={styles.countdownLabel}>Expires in: {formattedCountdown}</Text>

        {statusMessage ? (
          <Text style={styles.statusText}>{statusMessage}</Text>
        ) : null}

        <TouchableOpacity
          style={[styles.button, submitting && styles.buttonDisabled]}
          onPress={handleValidate}
          disabled={submitting}
        >
          <Text style={styles.buttonText}>
            {submitting ? 'Verifying...' : 'Verify OTP'}
          </Text>
        </TouchableOpacity>

        <View style={styles.footerRow}>
          <TouchableOpacity
            onPress={handleResend}
            disabled={resendCooldown > 0}
          >
            <Text
              style={[
                styles.linkText,
                resendCooldown > 0 && styles.linkTextDisabled,
              ]}
            >
              {resendCooldown > 0
                ? `Resend OTP in ${resendCooldown}s`
                : 'Resend OTP'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={confirmBack}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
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
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#e5e7eb',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 24,
  },
  email: {
    color: '#f9fafb',
    fontWeight: '600',
  },
  demoOtpBox: {
    backgroundColor: '#1e3a5f',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    alignItems: 'center',
  },
  demoOtpLabel: {
    color: '#93c5fd',
    fontSize: 12,
    marginBottom: 6,
  },
  demoOtpCode: {
    color: '#fbbf24',
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 6,
  },
  otpInput: {
    letterSpacing: 8,
    fontSize: 24,
    textAlign: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderColor: '#1f2937',
    borderWidth: 1,
    color: '#e5e7eb',
    backgroundColor: '#020617',
    marginBottom: 8,
  },
  countdownLabel: {
    textAlign: 'center',
    color: '#9ca3af',
    marginBottom: 12,
  },
  statusText: {
    textAlign: 'center',
    color: '#f97316',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#22c55e',
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#0f172a',
    fontWeight: '600',
    fontSize: 16,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  linkText: {
    color: '#60a5fa',
    fontWeight: '500',
  },
  linkTextDisabled: {
    color: '#4b5563',
  },
  cancelText: {
    color: '#9ca3af',
  },
});

export default OtpScreen;

