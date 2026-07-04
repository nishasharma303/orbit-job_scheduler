# Orbit — Distributed Job Scheduler

A production-inspired distributed job scheduling platform: multi-tenant orgs/projects/queues, atomic job claiming across worker processes (`FOR UPDATE SKIP LOCKED`), configurable retry backoff, a dead letter queue, and a real-time dashboard.

```
distributed-job-scheduler/
├── backend/     Express + Prisma + PostgreSQL REST API + Socket.io
├── worker/      Standalone Node worker service (polls, claims, executes jobs)
├── frontend/    React + Vite + Tailwind + Zustand dashboard
└── docs/        Architecture, ER diagram, API reference
```

## What's implemented in this build

- JWT auth (register/login/me), bcrypt password hashing, role-aware org membership (ADMIN/MEMBER)
- Organizations → Projects → Queues → Jobs hierarchy, all CRUD
- **Organization member management**: invite by email, change role, remove member — with last-admin protection and RBAC-gated UI (only admins see invite/role/remove controls)
- Queue pause/resume, priority, concurrency limit, retry policy (fixed/linear/exponential), and a full **queue settings edit UI** (name, description, priority, concurrency, shard key, retry policy)
- Job types: Immediate, Delayed, Scheduled, Recurring, Batch
- **Recurring jobs actually run**: the worker has a dedicated cron scheduler (`worker/src/cronScheduler.js`, using `cron-parser`) that polls for due `ScheduledJob` rows every 30s and spawns fresh QUEUED job instances on schedule, advancing `nextRunAt` after each run
- Full job lifecycle: QUEUED → SCHEDULED → CLAIMED → RUNNING → COMPLETED / RETRY → DEAD_LETTER
- Atomic claiming via raw SQL transaction with `FOR UPDATE SKIP LOCKED` — safe for N concurrent worker processes
- Retry strategies (fixed/linear/exponential backoff) with attempt/reason metadata
- Dead Letter Queue with retry/delete, retry wrapped in a **distributed advisory lock** so two admins clicking retry at once can't double-queue a job
- Execution logging: worker, start/end time, duration, result, error, retry count
- Worker heartbeats every 10s, graceful shutdown draining in-flight jobs
- Dashboard metrics: totals, success/failure rate, avg execution time, jobs-per-hour chart, status distribution
- Real-time updates via Socket.io with a 10s polling fallback
- Pagination, filtering, searching, sorting on job lists
- Layered backend architecture (routes → middlewares → controllers → services → Prisma → DB)
- Seed script, smoke tests (Jest + Supertest)

### Bonus features (all implemented, some as lightweight abstractions per the spec)

- **Workflow dependencies**: jobs can declare `dependsOnJobId`; the worker's claim query only claims a job once its dependency has reached `COMPLETED`. Settable from the "New Job" modal.
- **Rate limiting**: `express-rate-limit` on the whole API (300 req/15min) with a stricter limit on `/auth/*` (20 req/15min).
- **Distributed locking**: a reusable `withLock(key, fn)` abstraction (`backend/src/utils/distributedLock.js`) built on Postgres advisory locks (`pg_try_advisory_lock`), applied to DLQ retries. This is separate from the row-level `FOR UPDATE SKIP LOCKED` used for job claiming — it's a general-purpose named mutex any future feature can reuse.
- **Queue sharding abstraction**: queues carry a `shardKey` (default `"default"`); workers can be assigned `WORKER_SHARD` and will only claim from queues in their shard, plus the shared `"default"` pool. Editable from the queue settings UI.
- **RBAC**: enforced both server-side (`requireOrgRole` middleware on admin-only routes) and in the UI (member management controls only render for admins).
- **AI-generated failure summary (placeholder)**: a "AI Failure Summary" button appears on failed/retrying/dead-lettered jobs. It calls `POST /jobs/:jobId/ai-summary`, which returns a deterministic heuristic summary of the job's recent failures (no LLM call) — wired up so a real model call can be dropped in later without changing the API shape or the frontend.

## Still open for a future pass

- Full test coverage (only auth + a queue smoke test are included)
- A dedicated org/project settings page beyond what's covered by the modals shown above
- Real AI-backed failure analysis (the placeholder above is heuristic, not an LLM call, by design per the original spec)

These are flagged here so nothing is presented as done when it isn't.

---

## 1. Prerequisites

- Node.js 18+
- PostgreSQL 14+ running locally (or a connection string to a hosted instance)
- npm

## 2. Set up PostgreSQL

Create a database:

```bash
psql -U postgres -c "CREATE DATABASE job_scheduler;"
```

## 3. Backend setup

```bash
cd backend
cp .env.example .env
# edit .env -> set DATABASE_URL to your Postgres connection string, and JWT_SECRET to a random string

npm install
npx prisma generate
npx prisma migrate dev --name init   # creates all tables
npm run seed                          # optional: creates a demo org/project/queue/jobs + admin@example.com / Password123!

npm run dev                           # starts API on http://localhost:4000
```

## 4. Worker setup

Open a **second terminal**. You can run multiple copies of this to simulate a worker fleet.

```bash
cd worker
cp .env.example .env
# edit .env -> same DATABASE_URL as backend

npm install
npx prisma generate

npm run dev                           # starts polling for claimable jobs
```

Run a second worker in a third terminal (same steps) to see atomic claiming across processes — only one worker will ever pick up a given job.

## 5. Frontend setup

Open a **third (or fourth) terminal**.

```bash
cd frontend
cp .env.example .env
# defaults already point at http://localhost:4000

npm install
npm run dev                           # opens http://localhost:5173
```

## 6. Try it out

1. Go to `http://localhost:5173/register` and create an account (or log in with the seeded `admin@example.com` / `Password123!`).
2. Create an Organization → Project → Queue.
3. Create a Job (try `simulateFailure: true` to watch the retry → dead letter flow).
4. Watch the Dashboard and Workers pages update live as the worker process claims and executes jobs.
5. Check the Dead Letter Queue page after a job exhausts its retries, and retry it from there.

## Environment variables

**backend/.env**
| Variable | Description |
|---|---|
| PORT | API port (default 4000) |
| DATABASE_URL | PostgreSQL connection string |
| JWT_SECRET | Secret used to sign JWTs |
| JWT_EXPIRES_IN | Token lifetime (default 7d) |
| CLIENT_URL | Frontend origin, for CORS |

**worker/.env**
| Variable | Description |
|---|---|
| DATABASE_URL | Same Postgres database as backend |
| WORKER_CONCURRENCY | Max jobs this process runs at once |
| POLL_INTERVAL_MS | How often to poll for claimable jobs |
| HEARTBEAT_INTERVAL_MS | How often to report a heartbeat |
| CRON_INTERVAL_MS | How often to check for due recurring jobs (default 30000) |
| WORKER_SHARD | Shard this worker is assigned to (default `"default"`, claims from every queue) |

**frontend/.env**
| Variable | Description |
|---|---|
| VITE_API_URL | Backend REST base URL |
| VITE_SOCKET_URL | Backend Socket.io URL |

## Design decisions

- **Atomic claiming** uses a raw `SELECT ... FOR UPDATE SKIP LOCKED` inside a Prisma `$transaction` rather than an application-level lock/queue table, so it scales correctly with Postgres's own MVCC guarantees and needs no external broker (Redis/RabbitMQ) for correctness.
- **Retry timing** is stored by advancing a RETRY job's `updatedAt` into the future by the computed backoff delay; the claim query treats `RETRY` jobs as claimable once `updatedAt <= NOW()`. This avoids adding a separate `nextRetryAt` column while keeping the claim query simple — noted here since it's a deliberate (if slightly unusual) modeling choice.
- **Soft deletes** are used for Organizations, Projects, Queues, and Jobs (`deletedAt`), while join/log/execution rows cascade-delete, since losing scheduler history is worse than losing a duplicate FK row.
- **Worker is a fully separate Node app** (own `package.json`, own generated Prisma client) so it can be deployed, scaled, and restarted independently of the API, matching how this would run in production.

See `docs/ARCHITECTURE.md` for diagrams and `docs/API.md` for the full endpoint reference.
