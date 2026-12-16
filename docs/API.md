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

## Phase 2 - tracking (authenticated; always scoped to the token's user)

**Dates.** Every tracking date is the user's *local* calendar day as `YYYY-MM-DD`, chosen by the client (never derived from UTC on the server) and stored in a Postgres `DATE`. Writes are accepted for past days and today (anywhere on Earth), otherwise 400 `FUTURE_DATE`. When a read omits `date`, the server uses today in the time zone saved in the user's settings. Paginated history endpoints take `before` (exclusive date) / `cursor` and return `nextBefore` / `nextCursor` (`null` when finished).

### Salah
| Method | Path | Notes |
|---|---|---|
| GET | `/salah/day?date=` | Five prayers with `PENDING` / `COMPLETED` / `MISSED`, counts and percent. |
| PUT | `/salah/:date/:prayer` | Body `{ status, place?, manner? }` (`place` `MASJID`/`HOME`, `manner` `JAMAAH`/`SOLO`; omit = keep, `null` = clear; stored only for COMPLETED prayers of male users). `prayer` is `FAJR DHUHR ASR MAGHRIB ISHA`. `PENDING` deletes the row; unique per user/date/prayer, so saves are idempotent. |
| GET | `/salah/stats?date=` | `day`, `week` (7 days ending on `date`), `month` (calendar month, percent counts days up to `date`), `overall` (since first record). |
| GET | `/salah/history?before=&limit=` | Previous days, newest first (limit <= 31). |

### Dhikr
| Method | Path | Notes |
|---|---|---|
| GET | `/dhikr` | `{ builtIn, custom }`. Built-in items carry `arabic`, `transliteration`, `translation`, `source`, default `targetCount`. |
| POST / PATCH / DELETE | `/dhikr`, `/dhikr/:id` | Custom dhikr only (max 100). Built-in -> 403 `BUILTIN_READONLY`. Deleting keeps past sessions (name snapshot). |
| POST | `/dhikr/sessions` | `{ dhikrId, count, targetCount?, date, clientId? }`. Same `clientId` returns the original session (retry-safe). |
| GET | `/dhikr/sessions?date=&cursor=&limit=` | Session history, newest first. |
| GET | `/dhikr/daily?before=&limit=` | Daily totals, newest first, today included by default. |
| GET | `/dhikr/total?date=` | `{ totalCount, sessionCount }` for one day. |

### Adhkar & duas
| Method | Path | Notes |
|---|---|---|
| GET | `/adhkar/categories?date=` | Categories (`morning evening dailyDuas beforeSleep afterWaking general`) with `completed` / `total` for the day. |
| GET | `/adhkar/categories/:key/items?date=` | Items with Arabic, transliteration, meaning, `source`, `repetitions`, and the day's `count` / `completed`. |
| PUT | `/adhkar/items/:itemId/completion` | `{ date, count }`; capped at `repetitions`; `0` removes the record. |
| GET | `/adhkar/history?before=&limit=` | Days with activity: `{ date, completed, total }`. |

### Habits
| Method | Path | Notes |
|---|---|---|
| GET | `/habits?date=` | Habits that applied on that day, with progress and completion percent. Starter habits are copied once per user on first use. |
| POST | `/habits` | `{ name, description?, category, trackingType: SIMPLE\|COUNT, targetCount? }` (max 50 active). |
| GET / PATCH / DELETE | `/habits/:id` | DELETE is permanent but keeps past records. |
| POST | `/habits/:id/archive`, `/habits/:id/restore` | Archiving hides it from today onward; earlier days keep it. |
| GET | `/habits/archived` | Archived habits. |
| PUT | `/habits/:id/progress` | `{ date, completed }` (simple) or `{ date, count }` (count-based). |
| GET | `/habits/history?before=&limit=` | Days with progress: `{ date, completed, total, percent }`. |

### Dashboard
`GET /stats?date=&days=7..90` returns Salah (completed/missed, daily series, male-only Jama'ah/Masjid breakdown), Dhikr (totals, daily, top, target progress) and Habit (daily completion, consistency) statistics for the days ending on `date`.

`PATCH /users/me` also accepts `gender` (`MALE`/`FEMALE`, private; returned only to its owner along with `madhabSet`).

`GET /dashboard?date=` returns `{ date, salah, dhikr, adhkar, habits }` summaries for the day in one request.

## Common error codes

`VALIDATION_ERROR`, `INVALID_CREDENTIALS`, `INVALID_PHONE`, `EMAIL_TAKEN`, `PHONE_TAKEN`, `EMAIL_IN_USE`, `INVALID_REFRESH_TOKEN`, `INVALID_TOKEN`, `INVALID_RESET_TOKEN`, `IDENTIFIER_REQUIRED`, `FUTURE_DATE`, `INVALID_DATE`, `BUILTIN_READONLY`, `LIMIT_REACHED`, `NOT_FOUND`, `MAIL_NOT_CONFIGURED`, `GOOGLE_NOT_CONFIGURED`, `INVALID_GOOGLE_TOKEN`, `RATE_LIMITED`.

## Phase 3 + 4: location, prayer times, notifications, reminders
All routes require `Authorization: Bearer <accessToken>` and are scoped to the token's user.

| Method & path | Purpose |
|---|---|
| `GET /location` | Saved location or `null` |
| `PUT /location` | Save. `{mode:"AUTO",latitude,longitude}` (city + IANA zone resolved server-side) or `{mode:"MANUAL",city,region?,country?,countryCode?,latitude,longitude,timezone?}` |
| `GET /location/search?q=&countryCode=&lang=` | City search (Open-Meteo geocoder, keyless) |
| `GET /location/reverse?lat=&lon=&lang=` | Reverse geocode (OSM Nominatim) + IANA zone |
| `GET /location/countries?lang=` | Localized country list |
| `GET /prayer/settings` / `PATCH /prayer/settings` | `method`, `madhab` (SHAFI/HANAFI), `fajrAngle`, `ishaAngle`, `ishaInterval`, `adjustments{FAJR,SUNRISE,DHUHR,ASR,MAGHRIB,ISHA}` (minutes) |
| `GET /prayer/times?date=YYYY-MM-DD` | Times for one local day at the saved location |
| `GET /prayer/times/range?from=&days=` | Up to 31 days. Each time: `{time: ISO instant, local: "HH:mm" at the location}` |
| `GET /notifications/prayers` / `PUT /notifications/prayers/:prayer` | Per-prayer `enabled`, `atPrayerTime`, `minutesBefore`, `sound` (DEFAULT/SILENT) |
| `GET /reminders`, `POST /reminders`, `PATCH /reminders/:id`, `DELETE /reminders/:id` | Custom reminders (DHIKR/ADHKAR/HABIT/CUSTOM; DAILY/WEEKLY/DAYS; ISO weekdays 1=Mon..7=Sun) |

Errors: `LOCATION_REQUIRED` (400), `GEOCODER_UNAVAILABLE` (502), `REMINDER_LIMIT`, `REMINDER_DAYS_INVALID` (400).
Prayer times are computed on demand with the `adhan` library and never stored.
