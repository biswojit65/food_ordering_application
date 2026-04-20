<div align="center">

# 🍔 SwiftEats

### Production-grade, real-time food delivery — end-to-end

A modern, full-stack food delivery platform built with staff-level engineering practices. Ship fast, scale safely, and trace every byte.

<br/>

![Node](https://img.shields.io/badge/Node.js-20.x-339933?style=for-the-badge&logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-14-000000?style=for-the-badge&logo=next.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.19-000000?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)

![Tests](https://img.shields.io/badge/tests-143%2F143%20passing-brightgreen?style=flat-square)
![Coverage](https://img.shields.io/badge/coverage-70%25%2B-green?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)
![PRs](https://img.shields.io/badge/PRs-welcome-ff69b4?style=flat-square)

<br/>

**[Quick Start](#-quick-start) · [Features](#-feature-highlights) · [Architecture](#-architecture) · [API](#-api-reference) · [Tests](#-testing) · [Deployment](#-deployment)**

</div>

---

## ✨ Why SwiftEats

> Most food-delivery demos stop at CRUD. SwiftEats ships the *hard parts*: idempotent checkout, optimistic vs. pessimistic locking, token-bucket rate limits, tag-invalidating Redis cache, cross-instance WebSocket fan-out via Redis pub/sub, BullMQ-driven async pipelines, and a strictly enforced state machine for orders.

<table>
<tr>
<td width="33%" valign="top">

### 🎯 Built for scale
- Stateless services behind Nginx
- Redis pub/sub for WebSocket fan-out
- BullMQ workers (extractable)
- Horizontal-scaling-ready from day one

</td>
<td width="33%" valign="top">

### 🛡️ Production-grade security
- JWT + rotating refresh tokens
- Google OAuth 2.0 · TOTP 2FA
- Role-based access (4 roles)
- Token-bucket rate limits (atomic Lua)

</td>
<td width="33%" valign="top">

### ⚡ Real-time by default
- Socket.IO w/ JWT handshake
- Live order tracking per-room
- Rider GPS → customer in ms
- In-app notifications via events

</td>
</tr>
</table>

---

## 🚀 Quick Start

```bash
# 1. Copy env
cp .env.example .env

# 2. Launch the entire stack (Postgres, Redis, backend, frontend, Nginx)
make up

# 3. Prepare the database
make migrate
make seed

# 4. Open the app
open http://localhost:8080
```

> First boot pulls images and installs deps — give it ~60s. Everything after is instant.

### 🔐 Seeded test accounts

All share the password **`Password123!`**.

| Role              | Email                   | Lands on       |
|-------------------|-------------------------|----------------|
| 👤 Customer        | `customer@swift.local`  | `/` (home)     |
| 🧑‍🍳 Restaurant owner | `owner@swift.local`     | `/owner`       |
| 🚴 Delivery partner | `rider@swift.local`     | `/rider`       |
| 🛠️ Admin           | `admin@swift.local`     | `/admin`       |

### 🔗 Service endpoints (via Nginx on :8080)

| URL                                            | Purpose                |
|------------------------------------------------|------------------------|
| [localhost:8080](http://localhost:8080)        | Next.js web app        |
| [localhost:8080/api/health](http://localhost:8080/api/health)         | Backend liveness       |
| [localhost:8080/api/health/ready](http://localhost:8080/api/health/ready) | Deep readiness (DB + cache) |
| `ws://localhost:8080/ws`                       | Socket.IO real-time    |

---

## 🗺️ Feature Highlights

<table>
<tr>
<td>✅ <b>Full RBAC</b> — 4 roles enforced in middleware + FSM</td>
<td>✅ <b>JWT + OAuth + 2FA</b> — bcrypt, rotating refresh, TOTP QR</td>
</tr>
<tr>
<td>✅ <b>Real-time order tracking</b> — Socket.IO + Redis pub/sub</td>
<td>✅ <b>Event-driven pipeline</b> — BullMQ with exp. backoff, 5 retries</td>
</tr>
<tr>
<td>✅ <b>Idempotent checkout</b> — body-hash + 24h replay window</td>
<td>✅ <b>Optimistic + pessimistic locks</b> — version CAS / <code>SELECT … FOR UPDATE</code></td>
</tr>
<tr>
<td>✅ <b>Tag-invalidating cache</b> — Redis TTL + stampede lock</td>
<td>✅ <b>Token-bucket rate limit</b> — atomic Lua, smooth refill</td>
</tr>
<tr>
<td>✅ <b>Advanced search</b> — query + cuisine + veg + sort, trigram + GIN indexes</td>
<td>✅ <b>Correlation IDs</b> — end-to-end (nginx → app → ws → logs)</td>
</tr>
<tr>
<td>✅ <b>Winston logging</b> — colorized dev, JSON prod</td>
<td>✅ <b>Graceful shutdown</b> — drain queues, close pool</td>
</tr>
<tr>
<td>✅ <b>Observability dashboard</b> — KPIs + queue depths + Redis memory</td>
<td>✅ <b>143 passing tests</b> — Jest + ts-jest + testing-library</td>
</tr>
</table>

---

## 🧭 Architecture

```mermaid
flowchart LR
    subgraph Client
        B[Browser / Mobile]
    end

    subgraph Edge
        N[Nginx<br/>reverse proxy<br/>rate-limit · gzip · WS upgrade]
    end

    subgraph App["Application tier (stateless)"]
        F[Next.js SSR<br/>shadcn/ui · React Query<br/>Framer Motion · Socket.IO]
        A[Express API<br/>Controller → Service → Repo<br/>Zod validation · RBAC · Helmet]
        W[BullMQ Workers<br/>orders · notifications · payments]
    end

    subgraph Data["Data tier"]
        P[(PostgreSQL 16<br/>orders · users · menu<br/>trigram + GIN indexes)]
        R[(Redis 7<br/>cache · cart · sessions<br/>pub/sub · rate-limit · queues)]
    end

    B -- HTTPS --> N
    N -- /_next/* · HTML --> F
    N -- /api/* --> A
    N -- /ws WebSocket --> A

    F -- SSR fetch --> A
    A -- SQL / tx --> P
    A -- cache / lock --> R
    A -- enqueue --> R
    W -- poll --> R
    W -- write --> P
    A -- pub --> R
    R -- sub fan-out --> A
    A -- socket push --> B

    style N fill:#2d3748,stroke:#4a5568,color:#fff
    style A fill:#2b6cb0,stroke:#2c5282,color:#fff
    style F fill:#319795,stroke:#2c7a7b,color:#fff
    style W fill:#805ad5,stroke:#6b46c1,color:#fff
    style P fill:#3182ce,stroke:#2c5282,color:#fff
    style R fill:#c53030,stroke:#9b2c2c,color:#fff
```

### 🔄 Order placement flow

```mermaid
sequenceDiagram
    autonumber
    participant C as Customer
    participant API as API (Express)
    participant PG as Postgres
    participant Q as BullMQ / Redis
    participant W as Worker
    participant WS as WebSocket
    participant O as Owner

    C->>API: POST /api/orders (Idempotency-Key)
    API->>API: idempotency check + validate
    API->>PG: BEGIN tx · insert order · items · history
    PG-->>API: OK (version=1)
    API->>Q: enqueue "order.created"
    API->>WS: publish order.created (pub/sub)
    WS-->>C: real-time: order created
    WS-->>O: real-time: new order in kitchen
    API-->>C: 201 { orderId, status: pending }

    Note over W: Async pipeline (retries, backoff)
    W->>PG: authorize payment (tx + FOR UPDATE)
    W->>PG: insert notification for owner
    W->>WS: payment.settled → customer
```

### 🧱 Why a modular monolith?

Sharp service boundaries (auth, restaurants, orders, payments, notifications, admin) in **one** process. Each module is self-contained — when load or team size demands it, any module is a clean cut to a separate service. No rewrites needed: events already flow through Redis pub/sub, workers already live in `workers/`, and the `constants/` registry makes cross-service contracts explicit.

---

## 🛠️ Tech Stack

<table>
<tr>
<th>Layer</th>
<th>Stack</th>
<th>Why</th>
</tr>
<tr>
<td><b>Frontend</b></td>
<td>Next.js 14 (App Router, SSR) · TypeScript · shadcn/ui · Tailwind · Radix · Framer Motion · React Query · Zustand · Socket.IO client</td>
<td>Best-in-class DX + server-side rendering for SEO on public pages; granular client state where it matters.</td>
</tr>
<tr>
<td><b>Backend</b></td>
<td>Node 20 · Express 4 · TypeScript · Zod · Passport · bcrypt · otplib · jsonwebtoken</td>
<td>Small auditable surface. Layered controller→service→repo, everything validated at the boundary.</td>
</tr>
<tr>
<td><b>Real-time</b></td>
<td>Socket.IO + Redis pub/sub bridge</td>
<td>Rooms, auto-reconnect, multi-instance fan-out without sticky sessions.</td>
</tr>
<tr>
<td><b>Async</b></td>
<td>BullMQ · IORedis</td>
<td>Production-hardened queues with built-in retries, DLQ patterns, rate limits.</td>
</tr>
<tr>
<td><b>Data</b></td>
<td>PostgreSQL 16 (pg_trgm, GIN, CITEXT) · Redis 7 (cache + queue + pub/sub)</td>
<td>Transactional data in PG, ephemeral + high-throughput state in Redis.</td>
</tr>
<tr>
<td><b>Infra</b></td>
<td>Docker Compose · Nginx (reverse proxy + rate limit + WS upgrade) · multi-stage Dockerfiles</td>
<td>One-command local dev, prod-ready images with standalone Next.js output.</td>
</tr>
<tr>
<td><b>Quality</b></td>
<td>Jest + ts-jest · Testing Library · ioredis-mock · Winston · ESLint · Prettier</td>
<td>Real integration tests without brittle network mocks.</td>
</tr>
</table>

---

## 📚 API Reference

Every endpoint returns an envelope:

```json
// success
{ "ok": true, "data": <payload>, "meta": {...}, "requestId": "nanoid" }

// failure
{ "ok": false, "error": { "code": "BAD_REQUEST", "message": "…", "details": {…} }, "requestId": "nanoid" }
```

### 🌐 Public

| Method | Endpoint                           | Description                     |
|:------:|------------------------------------|---------------------------------|
| `GET`  | `/api/health`                      | Liveness                        |
| `GET`  | `/api/health/ready`                | Deep readiness (DB + Redis)     |
| `GET`  | `/api/restaurants?q&cuisine&vegOnly&sort&page` | Paginated listing        |
| `GET`  | `/api/restaurants/cuisines`        | Cuisine facets                  |
| `GET`  | `/api/restaurants/:slugOrId`       | Detail (w/ full menu)           |
| `GET`  | `/api/menu/restaurant/:id`         | Menu by restaurant              |

### 🔑 Auth

| Method | Endpoint                  | Auth | Description                              |
|:------:|---------------------------|:----:|------------------------------------------|
| `POST` | `/api/auth/register`      | 🔓   | Email + password + role                  |
| `POST` | `/api/auth/login`         | 🔓   | Returns access + refresh (or 2FA prompt) |
| `POST` | `/api/auth/refresh`       | 🔓   | Rotates refresh, issues new access       |
| `POST` | `/api/auth/logout`        | 🔒   | Revokes all refresh tokens               |
| `POST` | `/api/auth/2fa/setup`     | 🔒   | Returns QR data URL + otpauth URI        |
| `POST` | `/api/auth/2fa/enable`    | 🔒   | Confirms TOTP code                       |
| `POST` | `/api/auth/2fa/disable`   | 🔒   | Removes TOTP                             |
| `GET`  | `/api/auth/google`        | 🔓   | OAuth redirect                           |
| `GET`  | `/api/auth/google/callback` | 🔓 | OAuth return                             |

### 🛒 Customer

| Method | Endpoint                 | Role           | Description                           |
|:------:|--------------------------|:--------------:|---------------------------------------|
| `GET`  | `/api/users/me`          | any auth       | Profile                               |
| `PATCH`| `/api/users/me`          | any auth       | Update profile                        |
| `GET`  | `/api/cart`              | `customer`     | Server-priced cart                    |
| `POST` | `/api/cart/items`        | `customer`     | Add item (server validates menu)      |
| `PATCH`| `/api/cart/items/:id`    | `customer`     | Update quantity (0 = remove)          |
| `DELETE`| `/api/cart`             | `customer`     | Clear cart                            |
| `POST` | `/api/orders`            | `customer`     | **Idempotent** — supply `Idempotency-Key` |
| `GET`  | `/api/orders`            | any auth       | List (scoped by role)                 |
| `GET`  | `/api/orders/:id`        | any auth       | Detail + history + live location      |
| `POST` | `/api/orders/:id/cancel` | `customer`     | Cancel (only `pending`/`confirmed`)   |

### 🧑‍🍳 Restaurant owner / Rider / Admin

| Method | Endpoint                   | Role                 | Description                              |
|:------:|----------------------------|:--------------------:|------------------------------------------|
| `PATCH`| `/api/orders/:id/status`   | owner · rider · admin| **FSM-enforced** transition              |
| `POST` | `/api/orders/:id/claim`    | `delivery_partner`   | Claim (pessimistic `SELECT … FOR UPDATE`) |
| `POST` | `/api/orders/:id/location` | `delivery_partner`   | Push GPS (ms-level WS fan-out)           |
| `POST` | `/api/menu`                | `restaurant_owner` · `admin` | Create menu item                 |
| `PATCH`| `/api/menu/:id`            | `restaurant_owner` · `admin` | Update · auto cache-invalidate   |
| `DELETE`| `/api/menu/:id`           | `restaurant_owner` · `admin` | Delete                           |
| `GET`  | `/api/admin/metrics`       | `admin`              | KPIs + queue depths + Redis memory       |
| `GET`  | `/api/admin/orders/recent` | `admin`              | Live ops feed                            |

### 📣 Notifications

| Method | Endpoint                           | Auth   | Description           |
|:------:|------------------------------------|:------:|-----------------------|
| `GET`  | `/api/notifications?page&unreadOnly` | auth | Paginated list        |
| `POST` | `/api/notifications/:id/read`      | auth   | Mark one read         |
| `POST` | `/api/notifications/read-all`      | auth   | Bulk mark             |

---

## 👮 Order State Machine

Transitions are **centrally defined** in [`order.state.ts`](backend/src/modules/orders/order.state.ts) and validated by both role and current status.

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> confirmed: owner / admin
    pending --> cancelled: customer / owner / admin
    confirmed --> preparing: owner / admin
    confirmed --> cancelled: owner / admin
    preparing --> ready_for_pickup: owner / admin
    ready_for_pickup --> out_for_delivery: rider / admin
    out_for_delivery --> delivered: rider / admin
    delivered --> [*]
    cancelled --> [*]
```

Attempting an illegal transition (e.g. `customer` trying `pending → preparing`) returns a typed `403 FORBIDDEN` with the exact reason.

---

## 🔐 Security

- **Transport** — Nginx sits at :8080 with security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`); TLS-ready for prod.
- **Passwords** — bcrypt with configurable rounds (`BCRYPT_ROUNDS=12` default).
- **JWTs** — short-lived access (15m), rotating refresh tokens (14d), revocation via Redis-backed jti store.
- **2FA** — TOTP (RFC 6238) with QR enrolment. Compatible with Authy, Google Authenticator, 1Password.
- **Validation** — every DTO is a Zod schema; boundary checks on `body`, `query`, `params`.
- **Rate limit** — Nginx (coarse, IP) + per-user token bucket via atomic Lua script (smooth refill, burst-friendly).
- **CSRF** — stateless JWT in `Authorization` header; cookies SameSite=Lax when enabled.
- **Secrets** — all in `.env`, validated on boot with Zod.
- **Input sanitization** — HPP middleware, Helmet, strict CORS allowlist.
- **Idempotency** — `Idempotency-Key` + SHA-256 body hash prevents double-charges on client retry.

---

## ⚡ Caching Strategy

Three cooperating layers with **precise invalidation**:

| Layer       | Storage         | TTL      | Invalidation                   |
|-------------|-----------------|----------|--------------------------------|
| HTTP client | React Query     | 30–300s  | `invalidateQueries(queryKey)`  |
| App         | Redis + tags    | 60–300s  | `invalidateTag('restaurants:list')` |
| Database    | Trigram + GIN   | —        | `EXPLAIN`-driven                |

**Tag-based invalidation** — every cached entry stores its tag memberships. A menu edit calls `invalidateRestaurant(id)` which fans out across all affected keys in a single Redis pipeline.

**Stampede protection** — short `SET NX EX` lock gates recomputation on a miss. Waiters re-read 80ms later.

---

## 🚦 Rate Limiting (Token Bucket)

Implemented atomically in a **single Lua script** — smooth refills, no thundering-herd at window boundaries.

```ts
// Burst 20 instantly, sustained 20 per 15min — per (ip + email)
authLimiter = {
  capacity: 20,          // burst
  refillRate: 20 / 900,  // tokens/sec
  keyGenerator: req => `${req.ip}:${req.body.email}`,
}
```

Response headers follow RFC 9331:
```
RateLimit-Limit: 20
RateLimit-Remaining: 12
RateLimit-Policy: "20;w=900"
Retry-After: 23       # when rejected
```

---

## 🔄 Concurrency Playbook

| Scenario                            | Mechanism                            | Why                                          |
|-------------------------------------|--------------------------------------|----------------------------------------------|
| Double-submit checkout              | `Idempotency-Key` + body hash        | Safe client retry; no duplicate orders       |
| Two owners confirming same order    | Optimistic `version` CAS             | Lock-free on hot read path                   |
| Two riders claiming same delivery   | `SELECT … FOR UPDATE` inside tx      | At-most-once assignment                      |
| Payment retry                       | `ON CONFLICT` + gateway ref          | Idempotent capture                           |
| Cache stampede on cold key          | Short `SET NX EX` lock               | One DB hit, everyone else reads the value    |
| WebSocket fan-out across instances  | Redis pub/sub event bus              | Multi-instance without sticky sessions       |

---

## 🧪 Testing

```bash
make test              # backend (Jest + ts-jest + ioredis-mock)
make test-frontend     # frontend (Jest + Testing Library)
make test-coverage     # backend with coverage report
```

<div align="center">

### ✅ 143 / 143 tests passing across 26 suites

| Suite         | Files | Tests | Focus                                          |
|---------------|:-----:|:-----:|------------------------------------------------|
| **Backend**   | 13    | 77    | FSM · cache · JWT · idempotency · auth · rate limit · cart · validation |
| **Frontend**  | 13    | 66    | utils · hooks · stores · services · components · API client · optimistic UI |

</div>

<details>
<summary><b>Backend suites</b></summary>

| File                                   | What it covers                                      |
|----------------------------------------|-----------------------------------------------------|
| `order.state.test.ts`                  | FSM transitions per role (positive + negative)      |
| `errors.test.ts`                       | Full error hierarchy + prototype chain              |
| `response.test.ts`                     | Success / failure envelope contract                 |
| `validate.test.ts`                     | Zod middleware across body/query/params             |
| `cache.test.ts`                        | get/set/TTL + tag invalidation + stampede protection |
| `token.service.test.ts`                | Access + rotating refresh + blacklist               |
| `tokenBucket.test.ts`                  | Capacity/refill/isolation/retry-after/cost          |
| `rateLimit.middleware.test.ts`         | Headers + 429 response                              |
| `idempotency.test.ts`                  | No-key / malformed / replay / body-hash collision   |
| `auth.middleware.test.ts`              | Bearer / cookie / invalid / role guards             |
| `correlationId.test.ts`                | Incoming header reuse + generation                  |
| `errorHandler.test.ts`                 | AppError / ZodError / unknown → typed envelopes     |
| `cart.service.test.ts`                 | Add / update / mix restaurants / unavailable        |

</details>

<details>
<summary><b>Frontend suites</b></summary>

| File                                           | What it covers                                |
|------------------------------------------------|-----------------------------------------------|
| `src/lib/utils.test.ts`                        | `cn` · formatters · relative time             |
| `src/lib/tokenStore.test.ts`                   | Persistence + lifecycle                       |
| `src/lib/apiClient.test.ts`                    | Envelope unwrap · idempotency header · errors |
| `src/hooks/useDebouncedValue.test.ts`          | Timing + reset behavior                       |
| `src/hooks/useCart.test.tsx`                   | Query loading + optimistic mutation           |
| `src/stores/authStore.test.ts`                 | User state + token wipe                       |
| `src/services/cart.service.test.ts`            | API URL composition                           |
| `src/services/order.service.test.ts`           | Idempotency-Key threading + query strings     |
| `src/constants/routes.test.ts`                 | Route builders + URL encoding                 |
| `src/components/orders/statusTone.test.ts`     | Status → variant mapping                      |
| `src/components/ui/button.test.tsx`            | Variants · slot · disabled · click            |
| `src/components/ui/badge.test.tsx`             | Variant styling                               |
| `src/components/restaurants/RestaurantCard.test.tsx` | Rendering · veg badge · price level · cuisines |

</details>

---

## 📁 Project Structure

```
food_ordering_application/
├── 📜 docker-compose.yml         · one-command stack
├── 🛠️ Makefile                   · developer shortcuts
├── 🔐 .env.example               · all config externalised
├── 📘 README.md · claude.md      · user + deep technical docs
├── 🌐 nginx/nginx.conf           · reverse proxy, WS upgrade, rate-limit zones
│
├── 📦 backend/
│   ├── Dockerfile                · multi-stage (dev · build · prod)
│   ├── jest.config.js            · ts-jest + ioredis-mock
│   └── src/
│       ├── server.ts             · bootstrap + graceful shutdown
│       ├── app.ts                · express wiring (helmet · cors · hpp)
│       ├── config/env.ts         · zod-validated env
│       ├── constants/            · 🔑 single source of truth
│       │                            redis keys · queues · events · headers
│       │                            cache tags · error codes
│       ├── common/               · errors · response · asyncHandler · validate
│       ├── middleware/           · auth · rate-limit · correlation · idempotency
│       ├── infrastructure/
│       │   ├── db/               · pool · migrate · seed · reset · migrations/
│       │   ├── redis/            · shared + queue + sub factories
│       │   ├── cache/            · TTL + tag invalidation + stampede lock
│       │   ├── rateLimit/        · token bucket (atomic Lua)
│       │   ├── queue/            · BullMQ factory
│       │   ├── events/           · Redis pub/sub bus
│       │   ├── websocket/        · Socket.IO (JWT handshake)
│       │   └── logger/           · Winston
│       ├── modules/              · 🧱 each: controller + service + repo + dto
│       │   ├── auth/    users/    restaurants/    menu/
│       │   ├── cart/    orders/    payments/
│       │   ├── notifications/    admin/
│       │   └── routes.ts         · /api mount
│       └── workers/              · BullMQ workers (extractable)
│
└── 🎨 frontend/
    ├── Dockerfile                · multi-stage (dev · prod standalone)
    ├── jest.config.js            · next/jest + jsdom
    └── src/
        ├── app/                  · Next.js App Router (SSR)
        │                            /, /restaurants, /cart, /checkout
        │                            /orders, /login, /register, /profile
        │                            /admin, /owner, /rider, /notifications
        ├── components/           · ui/ (shadcn) · layout/ · home/ · orders/
        ├── constants/            · 🔑 queryKeys · storage · routes · socket · api
        ├── hooks/                · useAuth · useCart · useOrders · useNotifications
        ├── lib/                  · apiClient · tokenStore · utils · env
        ├── providers/            · Query · Auth · Socket · Theme
        ├── services/             · typed API layer per domain
        └── stores/               · zustand (auth only)
```

---

## ⚙️ Environment Variables

All configuration lives in the root `.env`. Copy from `.env.example` and customise.

<details>
<summary><b>🔐 General + Ports</b></summary>

| Key                 | Default               | Description                 |
|---------------------|-----------------------|-----------------------------|
| `NODE_ENV`          | `development`         |                             |
| `APP_NAME`          | `swift-eats`          |                             |
| `NGINX_PORT`        | `8080`                | Public entry                |
| `BACKEND_PORT`      | `4000`                | Direct API (bypass Nginx)   |
| `FRONTEND_PORT`     | `3000`                | Direct Next.js              |
| `POSTGRES_PORT`     | `5432`                |                             |
| `REDIS_PORT`        | `6379`                |                             |

</details>

<details>
<summary><b>🗄️ Postgres + Redis</b></summary>

| Key                  | Default                                                        |
|----------------------|----------------------------------------------------------------|
| `POSTGRES_USER`      | `swift`                                                        |
| `POSTGRES_PASSWORD`  | `swift_secret`                                                 |
| `POSTGRES_DB`        | `swift_eats`                                                   |
| `DATABASE_URL`       | `postgres://swift:swift_secret@postgres:5432/swift_eats`       |
| `REDIS_URL`          | `redis://redis:6379`                                           |

</details>

<details>
<summary><b>🔑 Auth</b></summary>

| Key                       | Default         | Description                         |
|---------------------------|-----------------|-------------------------------------|
| `JWT_ACCESS_SECRET`       | *change me*     | 15-min access token signer          |
| `JWT_REFRESH_SECRET`      | *change me*     | 14-day refresh token signer         |
| `JWT_ACCESS_TTL`          | `900`           | seconds                             |
| `JWT_REFRESH_TTL`         | `1209600`       | seconds                             |
| `BCRYPT_ROUNDS`           | `12`            | Password hashing cost               |
| `GOOGLE_CLIENT_ID`        | —               | OAuth                               |
| `GOOGLE_CLIENT_SECRET`    | —               | OAuth                               |
| `OAUTH_CALLBACK_URL`      | *auto*          |                                     |
| `TOTP_ISSUER`             | `SwiftEats`     | 2FA label in authenticator apps     |

</details>

<details>
<summary><b>🚦 Rate limiting + CORS + Logging</b></summary>

| Key                      | Default                         |
|--------------------------|---------------------------------|
| `RATE_LIMIT_WINDOW_MS`   | `60000`                         |
| `RATE_LIMIT_MAX`         | `120`                           |
| `CORS_ORIGIN`            | `http://localhost:8080`         |
| `LOG_LEVEL`              | `info` *(error/warn/info/http/debug)* |

</details>

<details>
<summary><b>🎨 Frontend (Next.js public)</b></summary>

| Key                          | Default                             |
|------------------------------|-------------------------------------|
| `NEXT_PUBLIC_API_URL`        | `http://localhost:8080/api`         |
| `NEXT_PUBLIC_WS_URL`         | `ws://localhost:8080`               |
| `NEXT_PUBLIC_APP_NAME`       | `SwiftEats`                         |

</details>

---

## 📊 Observability

- 📟 **Logs** — Winston, colored in dev, structured JSON in prod.
- 🔗 **Correlation IDs** — Nginx forwards/generates `X-Request-Id`; stamped on every log line, response header, and WebSocket event.
- 📈 **Metrics** — [`/api/admin/metrics`](http://localhost:8080/api/admin/metrics) exposes user counts, active orders, today's revenue, queue depths per BullMQ lane, Redis memory.
- ❤️ **Health** — `/api/health` (liveness) · `/api/health/ready` (DB + Redis ping).

---

## 🧰 Developer workflow

| Target               | What it does                                 |
|----------------------|----------------------------------------------|
| `make up`            | Start the full stack (detached)              |
| `make down`          | Stop containers                              |
| `make logs`          | Tail all logs                                |
| `make build`         | Build images                                 |
| `make rebuild`       | Rebuild from scratch (no cache)              |
| `make migrate`       | Run SQL migrations                           |
| `make seed`          | Seed realistic data (idempotent)             |
| `make reset-db`      | Drop + re-migrate + reseed                   |
| `make db-shell`      | `psql` into the running Postgres             |
| `make redis-shell`   | `redis-cli` into running Redis               |
| `make backend-shell` | sh into backend                              |
| `make test`          | Run backend Jest                             |
| `make test-frontend` | Run frontend Jest                            |
| `make test-coverage` | Backend coverage report                      |
| `make lint`          | Lint both projects                           |
| `make format`        | Prettier-format both projects                |
| `make clean`         | Stop + drop volumes + purge networks         |

---

## 📈 Scaling Strategy

**Horizontal** — every service is stateless. Scale backend by adding replicas behind Nginx. WebSocket state lives in Redis pub/sub, so no sticky sessions are required.

**Read-heavy paths** — listings + detail are cache-first with short TTLs. Behind the cache, Postgres serves via trigram + GIN indexes on `restaurants.cuisines` and `menu_items.category`.

**Write-heavy paths** — order placement is transactional; status transitions are optimistic (lock-free CAS via `version`); pickup claims are pessimistic `SELECT … FOR UPDATE`. Strict "no N+1" — items and history are loaded in batches.

**Background work** — BullMQ runs in-process today; flip one compose line to dedicated `worker-orders`, `worker-notifications`, `worker-payments` containers when load justifies it.

### 🛣️ Roadmap

- 🔒 Move refresh tokens to `HttpOnly; Secure; SameSite=Strict` cookies
- 📤 Outbox pattern for cross-commit event durability
- 🔍 Elasticsearch / Meilisearch for fuzzy restaurant search at scale
- 🌍 PostGIS-backed geo nearest-rider matching
- 📡 OpenTelemetry trace export (Tempo / Jaeger)
- 💳 Stripe / Razorpay gateway integration
- 📲 FCM / APNs push notifications
- 📊 Prometheus + Grafana dashboards

---

## 🚢 Deployment

The included Dockerfiles produce production-ready images:

```bash
# Backend: tsc → dist/, runs node dist/server.js
docker build --target prod -t swifteats-backend ./backend

# Frontend: next build w/ standalone output, runs node server.js
docker build --target prod -t swifteats-frontend ./frontend
```

For production:
1. Terminate TLS at Nginx (swap port `80` → `443 ssl`, mount cert/key).
2. Replace simulated `callGateway()` in [`payment.service.ts`](backend/src/modules/payments/payment.service.ts) with Stripe / Razorpay.
3. Split `backend` into `api` + `worker-*` containers and point them at the same Redis.
4. Point `DATABASE_URL` at managed Postgres (RDS, Cloud SQL, Neon).
5. Scale: `docker compose up --scale backend=4 --scale worker-orders=2`.

---

## 🧑‍💻 Contributing

1. Fork and clone.
2. `make up && make migrate && make seed`.
3. `make test` + `make test-frontend` must stay green.
4. Run `make format && make lint` before opening a PR.
5. Keep the constants registry (`backend/src/constants/`, `frontend/src/constants/`) canonical — no inline magic strings.

---

## 📄 Docs

- **[README.md](README.md)** (you are here) — setup, features, API, ops.
- **[claude.md](claude.md)** — deep technical trade-offs, why we chose each pattern, what we'd change at scale, operational runbook.

---

## 📜 License

MIT — see file headers where noted. Free to fork, remix, and ship.

---

<div align="center">

**Built with ☕ and a perpetual craving for tacos.**

Made with Next.js · Node.js · Postgres · Redis · Docker

⭐ If this repo helped you, consider starring it.

</div>
