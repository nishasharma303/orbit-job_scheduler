# REST API Reference

Base URL: `http://localhost:4000/api/v1`

All protected routes require `Authorization: Bearer <token>`.
All responses are shaped as `{ success, message, data?, meta? }`; errors as `{ success: false, message, details? }`.

## Auth

| Method | Path | Description |
|---|---|---|
| POST | /auth/register | Create an account `{ name, email, password }` |
| POST | /auth/login | Log in `{ email, password }` |
| GET  | /auth/me | Current user (protected) |
| POST | /auth/logout | Logout (stateless — discards token client-side) |

## Organizations

| Method | Path | Description |
|---|---|---|
| POST | /organizations | Create org `{ name }` |
| GET | /organizations | List orgs current user belongs to |
| GET | /organizations/:organizationId | Get one org |
| PUT | /organizations/:organizationId | Update (ADMIN only) |
| DELETE | /organizations/:organizationId | Soft delete (ADMIN only) |
| POST | /organizations/:organizationId/members | Add member by email `{ email, role? }` (ADMIN only) |
| PUT | /organizations/:organizationId/members/:memberId | Change a member's role `{ role }` (ADMIN only) |
| DELETE | /organizations/:organizationId/members/:memberId | Remove a member (ADMIN only, blocked if it's the last admin) |

## Projects

| Method | Path | Description |
|---|---|---|
| POST | /organizations/:organizationId/projects | Create project |
| GET | /organizations/:organizationId/projects | List projects |
| GET | /organizations/:organizationId/projects/:projectId | Get one |
| PUT | /organizations/:organizationId/projects/:projectId | Update |
| DELETE | /organizations/:organizationId/projects/:projectId | Soft delete (ADMIN) |

## Queues

| Method | Path | Description |
|---|---|---|
| POST | /projects/:projectId/queues | Create queue `{ name, priority, concurrencyLimit, retryPolicy }` |
| GET | /projects/:projectId/queues | List queues (with live status counts) |
| GET | /projects/:projectId/queues/:queueId | Get one |
| PUT | /projects/:projectId/queues/:queueId | Update settings |
| POST | /projects/:projectId/queues/:queueId/pause | Pause |
| POST | /projects/:projectId/queues/:queueId/resume | Resume |
| DELETE | /projects/:projectId/queues/:queueId | Soft delete |
| GET | /projects/:projectId/queues/:queueId/metrics | Success rate, avg exec time, recent executions |

## Jobs

| Method | Path | Description |
|---|---|---|
| POST | /queues/:queueId/jobs | Create job (immediate/delayed/scheduled/recurring). Accepts optional `dependsOnJobId` for workflow dependencies. |
| POST | /queues/:queueId/jobs/batch | Create a batch of jobs `{ name, count, payload }` |
| GET | /queues/:queueId/jobs | List jobs — supports `?page&limit&sortBy&sortOrder&status&type&search` |
| GET | /queues/:queueId/jobs/dead-letter | List dead-lettered jobs for this queue |
| GET | /jobs/:jobId | Get one job with executions + logs + dependency info |
| POST | /jobs/:jobId/retry | Requeue a job |
| POST | /jobs/:jobId/cancel | Cancel a job |
| DELETE | /jobs/:jobId | Soft delete |
| POST | /jobs/:jobId/dead-letter/retry | Requeue a dead-lettered job (guarded by a distributed advisory lock) |
| POST | /jobs/:jobId/ai-summary | Generate a heuristic failure summary (bonus feature placeholder — no LLM call) |

## Workers

| Method | Path | Description |
|---|---|---|
| GET | /workers | List all workers with latest heartbeat |
| GET | /workers/:workerId | Worker detail + recent heartbeats + active executions |

## Metrics

| Method | Path | Description |
|---|---|---|
| GET | /metrics/overview | Global dashboard counters (completed/running/failed/etc.) |
| GET | /metrics/jobs-per-hour | Hourly completed/failed counts, last 24h |

## Real-time events (Socket.io)

Emitted by the backend, consumed by the frontend dashboard:

- `job:created`
- `job:batch-created`
- `job:updated`
- `queue:updated`

The frontend also falls back to polling every 10 seconds in case a socket connection drops.
