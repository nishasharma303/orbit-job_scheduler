# Architecture

## Layered backend architecture

```mermaid
flowchart TD
    Client[React Frontend] -->|HTTP / REST| Controllers
    Client -->|WebSocket| SocketIO[Socket.io Gateway]

    subgraph Backend API
        Controllers --> Services
        Services --> Prisma[Prisma ORM]
        SocketIO --> Services
    end

    Prisma --> DB[(PostgreSQL)]

    subgraph Worker Fleet
        W1[Worker Process 1]
        W2[Worker Process 2]
        W3[Worker Process N]
    end

    W1 -->|FOR UPDATE SKIP LOCKED| DB
    W2 -->|FOR UPDATE SKIP LOCKED| DB
    W3 -->|FOR UPDATE SKIP LOCKED| DB

    W1 -->|heartbeat every 10s| DB
    W2 -->|heartbeat every 10s| DB
    W3 -->|heartbeat every 10s| DB
```

## Job lifecycle

```mermaid
stateDiagram-v2
    [*] --> QUEUED
    QUEUED --> SCHEDULED: delayed / cron / future runAt
    SCHEDULED --> CLAIMED: worker claims (FOR UPDATE SKIP LOCKED)
    QUEUED --> CLAIMED: worker claims
    CLAIMED --> RUNNING: execution starts
    RUNNING --> COMPLETED: success
    RUNNING --> RETRY: failure, attempts remain
    RETRY --> CLAIMED: backoff delay elapses
    RUNNING --> DEAD_LETTER: failure, attempts exhausted
    QUEUED --> CANCELLED: user cancels
    COMPLETED --> [*]
    DEAD_LETTER --> QUEUED: manual retry from DLQ
    CANCELLED --> [*]
```

## Request flow (layered)

```
Routes -> Middlewares (auth, validate) -> Controllers -> Services -> Prisma -> PostgreSQL
```

- **Controllers**: parse request, call service, shape the HTTP response
- **Services**: business logic, transactions, orchestration
- **Prisma**: typed data access layer
- **Middlewares**: auth (JWT), validation (express-validator), centralized error handling
