# SplitEase API

Standalone Node.js + Express backend using MongoDB/Mongoose and application-owned JWT authentication. Firebase is not used by this API.

## Setup

1. Install Node.js 20 or newer.
2. Run `cd server && npm install`.
3. Copy `.env.example` to `.env`.
4. Set `MONGODB_URI` and a long, random `JWT_SECRET` (at least 32 characters). Set `CLIENT_ORIGIN` to the frontend origin.
5. Start with `npm run dev`.
6. Check `http://localhost:5000/api/health`.

Never commit `.env`, database credentials, or JWT secrets.

## Authentication endpoints

- `POST /api/auth/register` — body: `{ "name": "A User", "email": "user@example.com", "password": "at-least-8-characters" }`.
- `POST /api/auth/login` — body: `{ "email": "user@example.com", "password": "..." }`.
- `GET /api/auth/me` — current authenticated user.
- `POST /api/auth/logout` — revokes all existing tokens for the current user by incrementing their token version.

Send the returned token on protected requests as `Authorization: Bearer <JWT>`. Passwords are hashed with bcrypt. Tokens expire according to `JWT_EXPIRES_IN` (default: 7 days). Logout invalidates previously issued tokens for that user.

## Payment endpoints

All `/api/payments` endpoints require this API's JWT.

- `POST /api/payments/initiate` — body: `{ "groupId": "...", "receiverUid": "...", "amount": 125, "clientRequestId": "unique-client-id" }`.
- `PATCH /api/payments/:paymentId/confirm` — receiver-only confirmation.
- `PATCH /api/payments/:paymentId/reject` — receiver-only rejection.
- `GET /api/payments/mine` — current user's payment records.

**UPI note:** Returning from a UPI app is not proof of payment. The receiver must verify receipt independently and explicitly confirm. This API records payment intent and receiver confirmation; it does not automatically verify bank transfers.

## Integration and production checklist

The existing frontend still has Firebase-dependent features. Removing Firebase from the API does not automatically migrate those frontend features or existing Firebase users/data. The frontend must be updated to use these auth endpoints and the new user IDs. Existing group/expense data migration and group-membership authorization are separate required steps.

Before production, add server-side group membership checks against the new authoritative database, rate limiting, audit logging, stricter request validation, secure deployment secrets, and tests. Do not trust client-supplied group/member IDs without checking membership server-side.