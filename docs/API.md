# API reference (v1)

Base path: `/api/v1`. All bodies are JSON.

Success: `{ "success": true, "data": ... }`
Error: `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }`

Authenticated endpoints need `Authorization: Bearer <accessToken>`. Access tokens live 15 minutes; refresh tokens 30 days and are single-use (rotated on every refresh). `/auth/*` is rate limited (30 requests / 15 min / IP).

## Auth

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/auth/register` | `fullName`, `email?`, `countryCode?` (`+91`), `mobileNumber?`, `password`, `language?` | At least one of `email` / `mobileNumber` is required; `countryCode` is required with a number. Returns `{ user, settings, tokens }` (201). 409 `EMAIL_TAKEN` / `PHONE_TAKEN` on duplicates. |
| POST | `/auth/login` | `identifier`, `password`, `defaultCountry?` | `identifier` is an email (contains `@`) or a mobile number. Numbers are normalized to E.164 before lookup; without a `+` prefix they are parsed in `defaultCountry` (ISO-2). Same 401 `INVALID_CREDENTIALS` for unknown user / wrong password. |
| POST | `/auth/google` | `idToken`, `language?` | ID token is verified on the server with Google's library (signature, issuer, expiry, audience in `GOOGLE_CLIENT_IDS`). Never merges into an existing account by email (409 `EMAIL_IN_USE`). 503 `GOOGLE_NOT_CONFIGURED` without client IDs. |
| POST | `/auth/refresh` | `refreshToken` | Returns a new `{ accessToken, refreshToken }`. Reusing a rotated token revokes all of the user's sessions. |
| POST | `/auth/logout` | `refreshToken` | Revokes the refresh token (idempotent). |
| POST | `/auth/forgot-password` | `email` | Always `{ sent: true }` whether or not the account exists. Emails a single-use link valid 30 minutes. 503 `MAIL_NOT_CONFIGURED` if no mail provider. Mobile-only accounts have no email and cannot reset (by design - there is no way to verify identity). |
| POST | `/auth/reset-password` | `token`, `newPassword` | Token is single-use and expires after 30 minutes. Revokes every refresh token of the user. 400 `INVALID_RESET_TOKEN`. |

## Users (authenticated; always scoped to the token's user)

| Method | Path | Body |
|---|---|---|
| GET | `/users/me` | - |
| PATCH | `/users/me` | `fullName?`, `email?` (nullable; Google accounts cannot change email; cannot remove the only identifier) |
| GET | `/users/settings` | - |
| PATCH | `/users/settings` | `language?` (`en ml ar hi ur`), `theme?` (`SYSTEM LIGHT DARK`), `timezone?` (IANA) |

## Common error codes

`VALIDATION_ERROR`, `INVALID_CREDENTIALS`, `INVALID_PHONE`, `EMAIL_TAKEN`, `PHONE_TAKEN`, `EMAIL_IN_USE`, `INVALID_REFRESH_TOKEN`, `INVALID_TOKEN`, `INVALID_RESET_TOKEN`, `IDENTIFIER_REQUIRED`, `MAIL_NOT_CONFIGURED`, `GOOGLE_NOT_CONFIGURED`, `INVALID_GOOGLE_TOKEN`, `RATE_LIMITED`.
