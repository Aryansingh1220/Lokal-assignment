export type OtpStatus =
  | 'valid'
  | 'expired'
  | 'incorrect'
  | 'max_attempts';

export interface OtpRecord {
  code: string;
  expiresAt: number; // timestamp ms
  attempts: number;
}

export type OtpStore = Record<string, OtpRecord | undefined>; // keyed by email

export interface Session {
  email: string;
  startedAt: number; // timestamp ms
}

