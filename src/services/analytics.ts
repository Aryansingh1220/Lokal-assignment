import AsyncStorage from '@react-native-async-storage/async-storage';

type AnalyticsEventType =
  | 'otp_generated'
  | 'otp_validation_success'
  | 'otp_validation_failure'
  | 'logout';

interface AnalyticsEvent {
  type: AnalyticsEventType;
  email?: string;
  metadata?: Record<string, unknown>;
  timestamp: number;
}

const STORAGE_KEY = '@app_analytics_logs';

async function appendEvent(event: AnalyticsEvent): Promise<void> {
  try {
    const existing = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed: AnalyticsEvent[] = existing ? JSON.parse(existing) : [];
    parsed.push(event);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    // Also log to console for easier debugging
    // eslint-disable-next-line no-console
    console.log('Analytics event:', event);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Failed to log analytics event', error);
  }
}

export const Analytics = {
  logOtpGenerated: async (email: string) => {
    await appendEvent({
      type: 'otp_generated',
      email,
      timestamp: Date.now(),
    });
  },
  logOtpValidationSuccess: async (email: string) => {
    await appendEvent({
      type: 'otp_validation_success',
      email,
      timestamp: Date.now(),
    });
  },
  logOtpValidationFailure: async (email: string, reason: string) => {
    await appendEvent({
      type: 'otp_validation_failure',
      email,
      metadata: { reason },
      timestamp: Date.now(),
    });
  },
  logLogout: async (email?: string) => {
    await appendEvent({
      type: 'logout',
      email,
      timestamp: Date.now(),
    });
  },
};

