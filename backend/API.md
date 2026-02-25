# Chainsub API Documentation

Base URL: `http://localhost:4000`

## Response Format

All endpoints return responses in this format:

```json
{
  "success": true|false,
  "data": <response data or null>,
  "message": "Human readable message",
  "errors": ["Error details"] // Only on failure
  "meta": {} // Optional metadata
}
```

## Error Codes

| HTTP Status | Description |
|-------------|-------------|
| 400 | Bad Request - Invalid input |
| 404 | Not Found - Resource doesn't exist |
| 409 | Conflict - Resource already exists |
| 500 | Internal Server Error |
| 502 | Bad Gateway - Payment gateway error |
| 503 | Service Unavailable |

---

## Health Check

### GET /health

Check API and database status.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "database": "connected",
    "timestamp": "2026-02-17T12:00:00.000Z"
  },
  "message": "API is running"
}
```

**Response (503):**
```json
{
  "success": false,
  "data": {
    "status": "unhealthy",
    "database": "disconnected",
    "timestamp": "2026-02-17T12:00:00.000Z"
  },
  "message": "Database connection failed"
}
```

---

## Payments

### POST /api/payments/create

Create a new crypto payment for a subscription plan.

**Request Body:**
```json
{
  "planId": "string (required)",
  "userId": "string (required)"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "data": {
    "paymentId": "clxyz123...",
    "externalId": "5678901234",
    "paymentUrl": "https://nowpayments.io/payment/?iid=5678901234",
    "amount": 9.99,
    "currency": "USD"
  },
  "message": "Payment created successfully"
}
```

**Error Responses:**

*Validation Error (400):*
```json
{
  "success": false,
  "data": null,
  "message": "Validation failed",
  "errors": [
    "planId is required",
    "userId is required"
  ]
}
```

*User Not Found (404):*
```json
{
  "success": false,
  "data": null,
  "message": "User not found",
  "errors": ["User with id 'xyz' does not exist"]
}
```

*Plan Not Found (404):*
```json
{
  "success": false,
  "data": null,
  "message": "Plan not found",
  "errors": ["Plan with id 'xyz' does not exist"]
}
```

*Active Subscription Exists (409):*
```json
{
  "success": false,
  "data": null,
  "message": "Active subscription exists",
  "errors": ["User already has an active subscription for this plan until 2026-03-17T12:00:00.000Z"]
}
```

*Pending Payment Exists (409):*
```json
{
  "success": false,
  "data": null,
  "message": "Pending payment exists",
  "errors": ["A pending payment for this plan already exists. Please complete the existing payment or wait for it to expire."],
  "meta": {
    "existingPaymentId": "clxyz...",
    "paymentUrl": "https://nowpayments.io/payment/?iid=..."
  }
}
```

*Payment Gateway Error (502):*
```json
{
  "success": false,
  "data": null,
  "message": "Payment gateway error",
  "errors": ["Invalid API key"]
}
```

---

### GET /api/payments/:id

Get payment details by ID.

**URL Parameters:**
- `id` - Payment ID

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "clxyz123...",
    "userId": "clabc456...",
    "planId": "cldef789...",
    "externalId": "5678901234",
    "status": "WAITING",
    "amount": 9.99,
    "currency": "USD",
    "paymentUrl": "https://nowpayments.io/payment/?iid=5678901234",
    "createdAt": "2026-02-17T12:00:00.000Z",
    "updatedAt": "2026-02-17T12:00:00.000Z",
    "plan": {
      "name": "Monthly Plan",
      "priceUsd": 9.99,
      "durationDays": 30
    },
    "user": {
      "email": "user@example.com"
    }
  },
  "message": "Payment retrieved successfully"
}
```

**Error Response (404):**
```json
{
  "success": false,
  "data": null,
  "message": "Payment not found",
  "errors": ["Payment with id 'xyz' does not exist"]
}
```

---

## Webhooks

### POST /api/webhooks/nowpayments

Handle NowPayments IPN (Instant Payment Notification) callbacks.

> **Note:** This endpoint is called by NowPayments servers, not by your frontend.

**Headers:**
| Header | Description |
|--------|-------------|
| `x-nowpayments-sig` | HMAC-SHA-512 signature of the payload |
| `Content-Type` | `application/json` |

**Request Body (from NowPayments):**
```json
{
  "payment_id": 5678901234,
  "invoice_id": 1234567890,
  "payment_status": "finished",
  "pay_address": "0x123...",
  "price_amount": 9.99,
  "price_currency": "usd",
  "pay_amount": 0.0035,
  "actually_paid": 0.0035,
  "pay_currency": "eth",
  "order_id": "user123_plan456_1708172400000",
  "order_description": "Chainsub - Monthly Plan subscription",
  "purchase_id": "abc123",
  "created_at": "2026-02-17T12:00:00.000Z",
  "updated_at": "2026-02-17T12:05:00.000Z"
}
```

**Success Response (200) - Status Updated:**
```json
{
  "success": true,
  "data": {
    "paymentId": "clxyz123...",
    "status": "CONFIRMING"
  },
  "message": "Payment status updated"
}
```

**Success Response (200) - Payment Completed:**
```json
{
  "success": true,
  "data": {
    "paymentId": "clxyz123...",
    "subscriptionId": "clabc456...",
    "status": "FINISHED"
  },
  "message": "Payment completed, subscription created"
}
```

**Success Response (200) - No Change (Idempotent):**
```json
{
  "success": true,
  "data": {
    "paymentId": "clxyz123...",
    "status": "FINISHED"
  },
  "message": "Webhook processed (no change)"
}
```

**Success Response (200) - Subscription Already Exists (Idempotent):**
```json
{
  "success": true,
  "data": {
    "paymentId": "clxyz123...",
    "subscriptionId": "clabc456...",
    "status": "FINISHED"
  },
  "message": "Webhook processed (subscription exists)"
}
```

**Error Responses:**

*Invalid Payload (400):*
```json
{
  "success": false,
  "data": null,
  "message": "Invalid payload",
  "errors": ["Missing payment_id or invoice_id"]
}
```

*Missing Signature (401):*
```json
{
  "success": false,
  "data": null,
  "message": "Unauthorized",
  "errors": ["Missing signature"]
}
```

*Invalid Signature (401):*
```json
{
  "success": false,
  "data": null,
  "message": "Unauthorized",
  "errors": ["Invalid signature"]
}
```

*Server Error (500):*
```json
{
  "success": false,
  "data": null,
  "message": "Internal server error",
  "errors": ["Failed to process webhook"]
}
```

### Signature Verification

NowPayments signs webhook payloads using HMAC-SHA-512. Verification process:

1. Sort the payload keys alphabetically
2. Stringify the sorted object
3. Create HMAC-SHA-512 hash using `WEBHOOK_SECRET`
4. Compare with the `x-nowpayments-sig` header (timing-safe)

### Idempotency Behavior

The webhook endpoint is designed to be idempotent:

| Scenario | Behavior |
|----------|----------|
| Same status received twice | Returns 200, no database changes |
| `finished` status with existing subscription | Returns 200, no duplicate subscription created |
| Payment not found in database | Returns 200 (acknowledged), prevents NowPayments retry loops |
| Concurrent webhook calls | Transaction ensures only one subscription is created |

### Security Considerations

1. **IP Whitelisting** (recommended): Whitelist NowPayments server IPs in production
2. **Signature Verification**: Always verify the HMAC signature
3. **HTTPS**: Ensure webhook URL uses HTTPS in production
4. **Response Time**: Respond within 3000ms to avoid timeouts

---

## Payment Status Values

| Status | Description |
|--------|-------------|
| WAITING | Payment created, waiting for user to pay |
| CONFIRMING | Payment detected, waiting for blockchain confirmations |
| CONFIRMED | Payment confirmed on blockchain |
| SENDING | Funds being sent to merchant |
| PARTIALLY_PAID | User paid less than required amount |
| FINISHED | Payment completed successfully |
| FAILED | Payment failed |
| REFUNDED | Payment was refunded |
| EXPIRED | Payment expired (user didn't pay in time) |

---

## Data Models

### User
```typescript
{
  id: string;
  email: string;
  walletAddress: string | null;  // Ethereum wallet address
  createdAt: DateTime;
}
```

### Plan
```typescript
{
  id: string;
  name: string;
  priceUsd: number;
  durationDays: number;
  createdAt: DateTime;
  updatedAt: DateTime;
}
```

### Subscription
```typescript
{
  id: string;
  userId: string;
  planId: string;
  status: "ACTIVE" | "EXPIRED" | "CANCELLED";
  startedAt: DateTime;
  expiresAt: DateTime;
  createdAt: DateTime;
  updatedAt: DateTime;
}
```

### Payment
```typescript
{
  id: string;
  userId: string;
  planId: string;
  externalId: string;  // NowPayments payment ID
  status: PaymentStatus;
  amount: number;
  currency: string;
  paymentUrl: string | null;
  createdAt: DateTime;
  updatedAt: DateTime;
}
```

---

## Subscriptions

### GET /api/subscriptions/me

Get current user's subscriptions. Requires authentication.

**Headers:**
| Header | Description |
|--------|-------------|
| `Authorization` | `Bearer <token>` (or token in cookie) |

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "subscriptions": [
      {
        "id": "clxyz123...",
        "status": "ACTIVE",
        "startedAt": "2026-02-17T12:00:00.000Z",
        "expiresAt": "2026-03-17T12:00:00.000Z",
        "createdAt": "2026-02-17T12:00:00.000Z",
        "plan": {
          "id": "clabc456...",
          "name": "Monthly Plan",
          "priceUsd": 9.99,
          "durationDays": 30
        }
      }
    ],
    "hasActiveSubscription": true
  },
  "message": "Subscriptions retrieved successfully",
  "meta": {
    "total": 1,
    "active": 1
  }
}
```

**Empty Response (200):**
```json
{
  "success": true,
  "data": {
    "subscriptions": [],
    "hasActiveSubscription": false
  },
  "message": "No subscriptions found",
  "meta": {
    "total": 0,
    "active": 0
  }
}
```

**Error Response (401):**
```json
{
  "success": false,
  "data": null,
  "message": "Authentication required",
  "errors": ["No token provided"]
}
```

---

### GET /api/subscriptions/check

Quick check if user has active subscription. Useful for access control.

**Headers:**
| Header | Description |
|--------|-------------|
| `Authorization` | `Bearer <token>` (or token in cookie) |

**Success Response (200) - Has Access:**
```json
{
  "success": true,
  "data": {
    "hasAccess": true,
    "expiresAt": "2026-03-17T12:00:00.000Z"
  },
  "message": "User has active subscription"
}
```

**Success Response (200) - No Access:**
```json
{
  "success": true,
  "data": {
    "hasAccess": false,
    "expiresAt": null
  },
  "message": "No active subscription"
}
```

**Error Response (401):**
```json
{
  "success": false,
  "data": null,
  "message": "Invalid token",
  "errors": ["Token is invalid or expired"]
}
```

---

## User / Wallet

### GET /api/me/wallet

Get the authenticated user's wallet address.

**Headers:**
| Header | Description |
|--------|-------------|
| `Authorization` | `Bearer <token>` (or token in cookie) |

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "walletAddress": "0x1234567890abcdef1234567890abcdef12345678"
  },
  "message": "Wallet address retrieved"
}
```

**Success Response (200) - No Wallet:**
```json
{
  "success": true,
  "data": {
    "walletAddress": null
  },
  "message": "Wallet address retrieved"
}
```

**Error Response (401):**
```json
{
  "success": false,
  "data": null,
  "message": "Authentication required",
  "errors": ["No token provided"]
}
```

---

### POST /api/me/wallet

Update the authenticated user's wallet address.

**Headers:**
| Header | Description |
|--------|-------------|
| `Authorization` | `Bearer <token>` (or token in cookie) |
| `Content-Type` | `application/json` |

**Request Body:**
```json
{
  "address": "0x1234567890abcdef1234567890abcdef12345678"
}
```

To remove wallet address:
```json
{
  "address": null
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "walletAddress": "0x1234567890abcdef1234567890abcdef12345678"
  },
  "message": "Wallet address updated"
}
```

**Success Response (200) - Removed:**
```json
{
  "success": true,
  "data": {
    "walletAddress": null
  },
  "message": "Wallet address removed"
}
```

**Error Responses:**

*Invalid Address Format (400):*
```json
{
  "success": false,
  "data": null,
  "message": "Validation failed",
  "errors": ["Invalid Ethereum address format"]
}
```

*Address Already In Use (409):*
```json
{
  "success": false,
  "data": null,
  "message": "Address already in use",
  "errors": ["This wallet address is already linked to another account"]
}
```

*Unauthorized (401):*
```json
{
  "success": false,
  "data": null,
  "message": "Authentication required",
  "errors": ["No token provided"]
}
```

### Wallet Address Validation

The endpoint validates Ethereum addresses using ethers.js `isAddress()` function:
- Must be a valid 42-character hex string starting with `0x`
- Both checksummed and lowercase addresses are accepted
- Addresses are stored in lowercase for consistency
