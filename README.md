# Deen Tracker (placeholder name) - Phase 1

Foundation + authentication for an Islamic deen-tracking mobile app. Phase 1 covers project setup, design system, five-language localization with RTL, authentication, profile and settings. No tracking features yet.

The app name is a placeholder: change `EXPO_PUBLIC_APP_NAME` / `APP_NAME` (mobile) and `APP_NAME` (backend).

## Stack

- **Mobile:** Expo SDK 58, React Native, TypeScript, Expo Router, React Hook Form + Zod, Axios, Zustand, Expo SecureStore, Reanimated
- **Backend:** Node.js, Express 5, TypeScript, Prisma 7, Neon PostgreSQL, JWT, Argon2id, Zod, Helmet, express-rate-limit, google-auth-library, nodemailer
- Modular monolith; business logic lives in services.

## Structure

```
backend/   Express API (src/modules/{auth,users,settings}, prisma/, tests/)
mobile/    Expo app (app/ = routes, src/{components,features,services,store,theme,i18n,...})
docs/      API.md
```
(`frontend/` is an empty folder that existed before Phase 1 and is unused.)

## Prerequisites

Node 22+, npm 11, a Neon PostgreSQL database, Expo Go or a dev build on a device/emulator.

## Backend setup

```bash
cd backend
cp .env.example .env        # fill in values (never commit .env)
npm install
npx prisma migrate deploy   # apply migrations (use `npx prisma migrate dev` while developing)
npx prisma generate
npm run db:check            # verifies the Neon connection
npm run dev                 # http://localhost:4000/api/v1/health
```

### Neon / Prisma

- `DATABASE_URL` = Neon **pooled** string (host contains `-pooler`), used by the app at runtime through Prisma's driver adapter.
- `DIRECT_URL` = Neon **direct** string (no `-pooler`), used by Prisma migrations (`prisma.config.ts` reads it; Prisma 7 keeps URLs out of `schema.prisma`).
- Use `sslmode=verify-full` in both. All queries go through Prisma Client.
- Migrations: `prisma/migrations/` (`init`, then `remove_otp_add_password_reset`, which also adds the `User_has_identifier_check` constraint: a user must have an email, a phone or a Google id).

### Backend environment variables

See `backend/.env.example`. Key ones: `JWT_ACCESS_SECRET`, `GOOGLE_CLIENT_IDS`, `MAIL_PROVIDER`, `RESET_LINK_BASE`, `CORS_ORIGINS`.

## Mobile setup

```bash
cd mobile
cp .env.example .env
npm install
npx expo start              # scan with Expo Go, or press a / i
```

`EXPO_PUBLIC_API_URL` is optional in development: the app derives `http://<your-LAN-ip>:4000/api/v1` from the Expo dev server. For the Android emulator use `http://10.0.2.2:4000/api/v1`.

## Authentication

- Register with an **email, a mobile number, or both** (at least one). Mobile numbers are validated/normalized to E.164; email and normalized phone are unique.
- Log in with one field ("Mobile number or email address") + password.
- Access JWT (15 min) + rotating refresh tokens (hashed in the DB, reuse detection, revoked on logout/password reset). Tokens are stored on-device only in SecureStore.
- **Password reset is email-only.** A single-use token (hashed in the DB, 30 min) is emailed as a deep link `deentracker://reset-password?token=...` (the app also accepts a pasted code). Accounts registered with a mobile number only cannot reset a password because there is no verified channel; the app states this plainly. Adding an email in Profile enables recovery.
- Google sign-in is optional; the ID token is verified server-side, and accounts are never auto-merged by email.
- There is no OTP / SMS anywhere in the product.

### Mail setup (password reset)

`MAIL_PROVIDER=smtp` with `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (any SMTP service: Resend, SES, Mailgun, Gmail app password...). `MAIL_PROVIDER=console` prints the reset link in the server console for local development only and is refused in production. With `none`, `/auth/forgot-password` returns 503 `MAIL_NOT_CONFIGURED`. Reset links use the app scheme, so they open the app only on a device where it is installed; set `RESET_LINK_BASE` to an https page that redirects into the app if you need links to work from any mail client.

### Google OAuth setup

1. Google Cloud Console: create OAuth clients (Web, plus Android and/or iOS).
2. Backend: `GOOGLE_CLIENT_IDS=<web>,<android>,<ios>`.
3. Mobile `.env`: `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `..._IOS_CLIENT_ID`, `..._ANDROID_CLIENT_ID`.
4. Google sign-in needs a development/production build (`npx expo run:android` / EAS); it does not work in Expo Go. Without IDs, the button shows a clear "not configured" message.

## Localization

English (default/fallback), Malayalam, Arabic, Hindi, Urdu in `mobile/src/i18n/locales/<lang>/`. All other locales are type-checked against the English shape, so a missing key fails `npm run typecheck`. Arabic/Urdu switch layout direction immediately (root `direction` style, mirrored icons, direction-aware screen transitions). The language is saved locally and in the user's settings.

## API

See [docs/API.md](docs/API.md).

## Tests

```bash
cd backend && npm test        # integration tests against your Neon DB (they create and delete their own users)
cd backend && npm run typecheck
cd mobile && npm run typecheck
```
Tests use real Prisma/Neon with Google verification and mail delivery stubbed. They are run against the same database as development - use a separate Neon branch for CI.

## Known limitations

- Not run on a physical device/emulator in this environment: the mobile app type-checks and bundles (Metro) but its UI/RTL behavior was not visually verified.
- Google login and real email delivery require your credentials and were not exercised against live services.
- Swipe-back gesture direction on iOS is not mirrored in RTL (back button and transitions are).
- Email addresses are not verified at registration; a mobile-only account can't recover its password.
