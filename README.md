# Ride booking portfolio demo (React Native)

An educational ride UI and local demo API, **not** a live Uber or transportation service. The new fictional ride workflow uses no real addresses, location permission, map credentials, payments, dispatch, or actual driver. Do not enter real personal or location data.

## Working feature slice

| Feature | What changed and why |
|---|---|
| Registration and login | Existing Express/Mongo signup and JWT login retained; validate scalar inputs and password size, avoid raw database exception responses, sign HS256 explicitly. API refuses startup without configured database and secret (32+ characters). |
| Configurable API | Mobile auth and demo ride API use `EXPO_PUBLIC_API_URL`, not a hardcoded machine IP. |
| Fictional estimator | Four invented locations on a grid, straight-line distance, ETA at 25 km/h plus 3 minutes, fare ₹35 + ₹12/km. Server calculates values; client cannot supply its own fare or owner. **Rule-based, not trained AI, traffic prediction or navigation.** |
| Lifecycle | Request → simulate start → simulate completion, or cancel before start. Persisted in MongoDB. Invalid/out-of-order transitions rejected; atomic status match prevents concurrent overwrites. |
| Activity | Account-scoped latest 50 demo rides replace static fake history; tab refreshes on focus. Open any ride to resume or inspect status. |
| Authorization | Signed expiring HS256 Bearer token, valid Mongo user ID and existing account required; owner from token only. Other accounts see 404 for guessed IDs. No driver or administrator roles yet. |

## Local setup

Requirements: Node.js 20+, MongoDB local instance (or authorized test database), pnpm and Yarn Classic, Expo-compatible mobile simulator/device. Run from a cloned repository. Use a fresh local database; never use a production connection.

### API development

1. Start local MongoDB on port 27017, create/select database `ride_demo`.
2. Open terminal in `Backend`. Copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`; Bash: `cp .env.example .env`).
3. Generate a random local secret using `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`; paste output only into your private JWT_SECRET field. Do not commit .env.
4. Run `pnpm install --frozen-lockfile`, then `pnpm start`.
5. The API listens on port 5000. Startup requires a working database.

### Mobile development

1. Open a second terminal in `Uber`. Copy `.env.example` to `.env`.
2. Set `EXPO_PUBLIC_API_URL` to `http://10.0.2.2:5000` for Android emulator, `http://localhost:5000` for iOS simulator, or your own development machine LAN address for a physical device (same private Wi-Fi; allow the local port only). Never use cleartext HTTP over public networks.
3. Run `yarn install --frozen-lockfile`, then `yarn start`.
4. Launch the Expo client on a compatible device or emulator. Existing map screens may need their optional map key; the fictional demo needs none. Register with fictional details such as Demo User / demo@example.invalid / 0000000000 and a unique disposable password. Log in.
5. Home → **Try fictional demo ride (no maps needed)**. Select two places → Get local estimate → Confirm demo ride. Simulate start and completion, or cancel while requested. Open Activity and refresh; select any ride to resume it. Log in as another fictional account to verify separate history.

## Architecture and API

```
React Native screens -> demoRideApi (HTTP + token) -> Express routes
  -> jwt.verify + existing account lookup -> owner-scoped MongoDB Ride model
  -> server-generated estimate and atomic status transition -> JSON -> UI
```

API prefix `/api/rides`; all endpoints require `Authorization: Bearer <your demo login token>`. Never paste a real token into documentation.

| Method | Path | JSON/input |
|---|---|---|
| POST | /api/auth/register | username, email, phone, password |
| POST | /api/auth/login | email, password (returns token) |
| POST | /api/rides/quote | {"pickup":"Demo Station","dropoff":"Demo Park"} |
| POST | /api/rides | Same two fields; 201 persisted ride |
| GET | /api/rides | Latest 50 owner rides |
| GET | /api/rides/:id | Detail of own ride |
| PATCH | /api/rides/:id/status | {"from":"requested","to":"in_progress"} |

For the above route, expected quote: 5 km, 15 minutes and 9500 paise (₹95.00). No charge. Status codes: 400 invalid request/transition; 401 missing or invalid session; 404 absent/not-owned; 409 stale transition; 503 dependency unavailable. MongoDB model has an owner/date index and timestamps. Atomic compare-and-set filters on owner, _id and expected status.

## Verification

Run `cd Backend && pnpm test`. Node's actual HTTP tests on isolated loopback Express exercise real signed JWT verification, expired/invalid/foreign identity denial, quote validation and server values, create/list/get ownership, invalid transition and simultaneous conflicting updates (one 200, one 409), terminal states. Local execution: 4/4 HTTP suites passed, and eight modified frontend JS/JSX files passed a syntax transpilation check. Repository and account lookups use injected in-memory test doubles: tests do **not** prove real MongoDB persistence or database concurrency. Actual Mongo integration, complete Expo build and device UI testing remain deployment gates.

## Deployment limitations

This project has not been deployed by this change. A production version requires HTTPS and restricted CORS, secure token storage/rotation and session revocation, rate limits, password/security audit, database backup/recovery and actual Mongo integration tests, mobile UI and end-to-end testing, privacy controls and accessibility testing. Existing legacy map screens are separate, exploratory work and may require external services; live maps, real ride dispatch, real billing, driver/admin applications, realtime updates, push notifications and trained ETA model are **not implemented by this slice**. Do not use the demo for actual transport.

## In simple words

The phone sends two pretend places to the server. The server checks the logged-in account, calculates a sample price and ETA, and saves the ride under that account in MongoDB. The phone can update the ride only in the allowed order, and Activity reads that account's saved history. Another user cannot look at the ride by guessing its identifier.

## Legacy UI screenshots (before this change)

![Home](https://github.com/user-attachments/assets/c68ebf53-a515-4221-8858-3d0a68558cdb)
![Map 1](https://github.com/user-attachments/assets/15317d2f-ff72-43c9-952d-b51bae530138)
![Map 2](https://github.com/user-attachments/assets/6a1f6dfd-c2d8-4367-88e6-931cdf4aa712)
![Map 3 (2)](https://github.com/user-attachments/assets/ead5784c-312b-4807-8d7d-c7a3cf164a8e)
![Services](https://github.com/user-attachments/assets/3a80c478-1cdc-44bf-ad83-a4431aee89a3)
![Activity](https://github.com/user-attachments/assets/c83905e4-4596-4e44-ad3b-979ce6d98897)
![Account](https://github.com/user-attachments/assets/6725ac63-712d-46a8-9451-304b81d431ef)
