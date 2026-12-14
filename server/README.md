# SplitEase API (initial scaffold)

Node.js + Express API using MongoDB for payment records. Firebase Authentication remains the identity provider; the API verifies Firebase ID tokens with Firebase Admin.

## Setup

1. Install Node.js 20 or newer.
2. Run `cd server && npm install`.
3. Copy `.env.example` to `.env` and set `MONGODB_URI`, `CLIENT_ORIGIN`, and `FIREBASE_SERVICE_ACCOUNT`.
4. Start with `npm run dev`.
5. Check `http://localhost:5000/api/health`.

Never commit `.env` or a Firebase service-account key.

## Payment endpoints

All `/api/payments` endpoints require `Authorization: Bearer <Firebase ID token>`.

- `POST /api/payments/initiate` — body: `{ "groupId": "...", "receiverUid": "...", "amount": 125, "clientRequestId": "unique-client-id" }`.
- `PATCH /api/payments/:paymentId/confirm` — receiver-only confirmation.
- `PATCH /api/payments/:paymentId/reject` — receiver-only rejection.
- `GET /api/payments/mine` — current user's payment records.

**Important:** UPI deep-link return is not proof of payment. `awaiting_confirmation` means the app recorded an intent, not that money moved. Only the receiver's explicit confirmation changes the record to `confirmed`. This initial API stores payment records; integration with the existing Firestore settlement ledger and real-time UI is the next milestone.

## Before production

Add group-membership authorization against the authoritative group store, rate limiting, audit logging, request validation, and deployment secrets. Do not trust client-supplied group/member IDs without checking membership server-side.
