import { send, EmailJSResponseStatus } from '@emailjs/react-native';
import { isEmailJsConfigured, EMAILJS } from '../config/emailjs';

/** Returns true if email was sent, false if EmailJS is not configured (demo mode). */
export async function sendOtpEmail(email: string, otp: string): Promise<boolean> {
  if (!isEmailJsConfigured()) {
    return false;
  }
  try {
    await send(
      EMAILJS.serviceId,
      EMAILJS.templateId,
      {
        email,
        otp,
        to_email: email,
      },
      { publicKey: EMAILJS.publicKey }
    );
    return true;
  } catch (err) {
    if (err instanceof EmailJSResponseStatus) {
      throw new Error(`Failed to send email: ${err.text ?? err.status}`);
    }
    throw err;
  }
}
