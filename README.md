## Passwordless Email + OTP Auth (React Native)

This project implements a **passwordless authentication flow** using **Email + OTP**, followed by a **Session screen with a live timer**, built with **React Native (Expo) + TypeScript**.

### 1. OTP Logic and Expiry Handling

- **OTP generation**
  - When the user enters an email and taps **Send OTP**, a 6-digit code is generated locally.
  - Generation is handled by the `AuthContext` (`src/context/AuthContext.tsx`) via `generateOtp(email)`.
  - OTPs are stored **per email**, not globally, in an in-memory map keyed by `email.toLowerCase()`.
- **Data stored per email**
  - `code`: 6-digit string.
  - `expiresAt`: timestamp in ms (`Date.now() + 60_000`).
  - `attempts`: number of validation attempts used.
- **Validation rules**
  - `validateOtp(email, code)` checks:
    - If no record exists → **incorrect**.
    - If `Date.now() > expiresAt` → **expired**.
    - If `attempts >= 3` → **max_attempts**.
    - If code mismatch:
      - Increments `attempts`.
      - If attempts reach 3 → **max_attempts**, otherwise **incorrect**.
    - If code matches:
      - OTP record is cleared for that email (invalidated).
      - A new `session` is created with `email` and `startedAt`.
- **OTP expiry**
  - Expires strictly at `expiresAt` (60 seconds after generation).
  - `getOtpRemainingMs(email)` exposes remaining time for UI countdown.
  - **Resend OTP**:
    - Calls `generateOtp(email)` again.
    - Overwrites the previous OTP record (invalidates old one).
    - Resets `attempts` to 0.

### 2. Data Structures Used and Why

- **OTP store**
  - Type: `OtpStore = Record<string, OtpRecord | undefined>` in `src/types/auth.ts`.
  - `OtpRecord` holds `{ code, expiresAt, attempts }`.
  - Stored in a **`useRef`** inside `AuthContext`:
    - `const otpStoreRef = useRef<OtpStore>({});`
    - This avoids global mutable variables while keeping OTP state outside of render logic.
    - Updates do not trigger re-renders unnecessarily (only session changes do).
- **Session**
  - Type: `Session` with `{ email: string; startedAt: number; }`.
  - Stored in `useState<Session | null>` inside `AuthContext`.
  - Exposed via context so multiple screens share the same session data.
- **Timer**
  - `useSessionTimer` hook in `src/hooks/useSessionTimer.ts`.
  - Uses:
    - `startedAt` from `Session`.
    - `setInterval` to update elapsed seconds.
    - Computes elapsed using `Date.now() - startedAt` so background/foreground transitions do not break accuracy.

### 3. External SDK Chosen and Why

- **SDK**: `@react-native-async-storage/async-storage`
  - Chosen as the external SDK because:
    - It is lightweight and well-documented.
    - It demonstrates reading/writing persistent storage and initializing a common SDK used in React Native apps.
    - It allows us to **log and persist analytics events** locally.
- **Integration Details**
  - Implemented in `src/services/analytics.ts`.
  - Key points:
    - Uses `AsyncStorage.getItem` / `setItem` on a key `@app_analytics_logs`.
    - Appends events to an in-memory array, then writes back a JSON-encoded list.
    - Also logs to `console.log` for easy debugging.
- **Events logged**
  - `otp_generated` — when an OTP is generated for an email.
  - `otp_validation_success` — when OTP validation succeeds.
  - `otp_validation_failure` — when OTP validation fails (with `reason` metadata: `expired`, `incorrect`, `max_attempts`, or `no_otp_for_email`).
  - `logout` — when the user logs out from the session screen.

### 4. Session Timer Behavior

- Implemented via `useSessionTimer` in `src/hooks/useSessionTimer.ts`.
- **Timer requirements:**
  - **Not reset on re-render**:
    - The timer is driven from `session.startedAt` stored in context, which is stable across re-renders.
  - **Stops correctly on logout**:
    - When `session` becomes `null`, `isActive` becomes `false` and the hook clears the interval and resets elapsed to 0.
  - **Cleans up on unmount**:
    - `useEffect` cleanup clears any active `setInterval` and removes `AppState` listeners.
  - **Background / foreground safe**:
    - Uses `Date.now() - startedAt` for elapsed calculation, so pausing in the background does not cause drift.
    - Listens to `AppState` changes and recalculates when returning to `active`.

### 5. What GPT Helped With vs What Was Implemented

- **GPT-assisted parts**
  - Designing a clean project structure with:
    - `screens/`, `hooks/`, `services/`, `types/`, and `context/`.
  - Implementing the boilerplate React Navigation and screen wiring (`App.tsx`).
  - Drafting the `AuthContext` logic and its API surface (`generateOtp`, `validateOtp`, `logout`, `getOtpRemainingMs`).
  - Implementing the AsyncStorage-based analytics service and its event schema.
  - Writing the `useSessionTimer` hook with interval + `AppState` handling.
  - Initial UI styles for the three screens.
  - Writing this README and describing the architecture.

- **Understanding and manual reasoning**
  - Interpreting the assignment requirements and translating them into:
    - Per-email OTP storage.
    - Proper attempt counting and expiry handling.
    - Separation of concerns between UI, business logic, and side effects.
  - Ensuring:
    - No logic is buried inside JSX expressions.
    - Hooks (`useState`, `useEffect`, `useMemo`, `useRef`, `useCallback`) have correct dependency arrays.
    - Intervals and listeners are correctly cleaned up.

### 6. Project Structure

- `App.tsx` — App entry and navigation (Login → OTP → Session).
- `src/context/AuthContext.tsx` — Central auth/OTP/session logic and public API.
- `src/screens/LoginScreen.tsx` — Email input + “Send OTP”.
- `src/screens/OtpScreen.tsx` — OTP input, countdown, resend, and verification.
- `src/screens/SessionScreen.tsx` — Session info and live duration timer + Logout.
- `src/hooks/useSessionTimer.ts` — Reusable session timer hook.
- `src/services/analytics.ts` — AsyncStorage-based event logging.
- `src/services/emailService.ts` — Sends OTP to the user’s email via EmailJS.
- `src/config/emailjs.ts` — EmailJS keys (you must add your own for real email).
- `src/types/auth.ts` — Shared TypeScript types.

### 7. Sending OTP by email (EmailJS setup)

The app sends the 6-digit OTP to the user’s email using [EmailJS](https://www.emailjs.com/) (no backend required).

1. **Sign up**: Create an account at [https://www.emailjs.com/](https://www.emailjs.com/).
2. **Email service**: In the dashboard, add an **Email Service** (e.g. Gmail) and connect your account so EmailJS can send from your address.
3. **Template**: Create an **Email Template** with at least these variables (so the app can fill them in):
   - `{{email}}` or `{{to_email}}` — recipient (the user’s email).
   - `{{otp}}` — the 6-digit code.
   Use these in the template body, e.g. “Your OTP is {{otp}}.”
4. **Security**: In **Account → Security**, enable **“Allow non-browser applications”** so the React Native app can call the API.
5. **Config in the app**: Open `src/config/emailjs.ts` and set:
   - `publicKey` — your EmailJS **Public Key** (Account or dashboard).
   - `serviceId` — the **Service ID** of the email service you added.
   - `templateId` — the **Template ID** of the template you created.

After this, “Send OTP” and “Resend OTP” will send the code to the email address the user entered.

### 8. Running the App

1. Install dependencies:
   - `npm install`
2. (Optional) Configure EmailJS so OTP is sent by email (see section 7). Without it, the app will show an error when sending OTP.
3. Start the Expo dev server:
   - `npm run start`
4. Run on device/emulator:
   - Press `a` for Android emulator or scan the QR code with Expo Go.

