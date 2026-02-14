/**
 * EmailJS configuration for sending OTP emails.
 *
 * Option A – Paste your keys here (replace the placeholders below):
 *
 * 1. Go to https://dashboard.emailjs.com/
 * 2. Public Key: Account → General → "Public Key" (or in the top-right profile)
 * 3. Service ID: Email Services → your service → "Service ID"
 * 4. Template ID: Email Templates → your template → "Template ID"
 * 5. Account → Security → turn ON "Allow non-browser applications"
 *
 * Option B – Use environment variables (recommended so you don’t commit keys):
 * Set EXPO_PUBLIC_EMAILJS_PUBLIC_KEY, EXPO_PUBLIC_EMAILJS_SERVICE_ID,
 * EXPO_PUBLIC_EMAILJS_TEMPLATE_ID (e.g. in .env or in EAS/Expo env).
 */

// Replace these with your real values from https://dashboard.emailjs.com/
export const EMAILJS = {
  publicKey: 'PMVwH8k5dHJv3HA-f',
  serviceId: 'service_7hmmjxd',
  templateId: 'template_9a9bbfn',
};

export const isEmailJsConfigured = (): boolean =>
  Boolean(
    EMAILJS.publicKey &&
      EMAILJS.publicKey !== 'PMVwH8k5dHJv3HA-f' &&
      EMAILJS.serviceId &&
      EMAILJS.serviceId !== 'service_7hmmjxd' &&
      EMAILJS.templateId &&
      EMAILJS.templateId !== 'template_9a9bbfn'
  );
