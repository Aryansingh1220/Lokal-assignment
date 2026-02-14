import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { OtpStore, OtpStatus, Session } from '@types/auth';
import { Analytics } from '@services/analytics';

const OTP_LENGTH = 6;
const OTP_EXPIRY_MS = 60_000;
const MAX_ATTEMPTS = 3;

interface AuthContextValue {
  session: Session | null;
  generateOtp: (email: string) => Promise<{ code: string }>;
  validateOtp: (
    email: string,
    inputCode: string
  ) => Promise<{ status: OtpStatus }>;
  logout: () => Promise<void>;
  getOtpRemainingMs: (email: string) => number;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [session, setSession] = useState<Session | null>(null);
  const otpStoreRef = useRef<OtpStore>({});

  const generateRandomOtp = useCallback(() => {
    const min = 10 ** (OTP_LENGTH - 1);
    const max = 10 ** OTP_LENGTH - 1;
    return String(Math.floor(Math.random() * (max - min + 1)) + min);
  }, []);

  const generateOtp = useCallback(
    async (email: string) => {
      const code = generateRandomOtp();
      const expiresAt = Date.now() + OTP_EXPIRY_MS;
      otpStoreRef.current[email.toLowerCase()] = {
        code,
        expiresAt,
        attempts: 0,
      };
      await Analytics.logOtpGenerated(email.toLowerCase());
      return { code };
    },
    [generateRandomOtp]
  );

  const validateOtp = useCallback(
    async (email: string, inputCode: string) => {
      const key = email.toLowerCase();
      const record = otpStoreRef.current[key];

      if (!record) {
        await Analytics.logOtpValidationFailure(key, 'no_otp_for_email');
        return { status: 'incorrect' as OtpStatus };
      }

      const now = Date.now();

      if (now > record.expiresAt) {
        await Analytics.logOtpValidationFailure(key, 'expired');
        return { status: 'expired' as OtpStatus };
      }

      if (record.attempts >= MAX_ATTEMPTS) {
        await Analytics.logOtpValidationFailure(key, 'max_attempts');
        return { status: 'max_attempts' as OtpStatus };
      }

      if (record.code !== inputCode) {
        otpStoreRef.current[key] = {
          ...record,
          attempts: record.attempts + 1,
        };
        const status: OtpStatus =
          record.attempts + 1 >= MAX_ATTEMPTS ? 'max_attempts' : 'incorrect';
        await Analytics.logOtpValidationFailure(
          key,
          status === 'max_attempts' ? 'max_attempts' : 'incorrect'
        );
        return { status };
      }

      // Successful validation
      otpStoreRef.current[key] = undefined;
      const newSession: Session = { email: key, startedAt: now };
      setSession(newSession);
      await Analytics.logOtpValidationSuccess(key);
      return { status: 'valid' as OtpStatus };
    },
    []
  );

  const logout = useCallback(async () => {
    const email = session?.email;
    setSession(null);
    await Analytics.logLogout(email);
  }, [session]);

  const getOtpRemainingMs = useCallback((email: string) => {
    const record = otpStoreRef.current[email.toLowerCase()];
    if (!record) return 0;
    return Math.max(0, record.expiresAt - Date.now());
  }, []);

  const value = useMemo(
    () => ({
      session,
      generateOtp,
      validateOtp,
      logout,
      getOtpRemainingMs,
    }),
    [session, generateOtp, validateOtp, logout, getOtpRemainingMs]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};

