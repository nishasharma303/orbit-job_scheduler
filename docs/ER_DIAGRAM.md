# Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ OrganizationMember : has
    Organization ||--o{ OrganizationMember : has
    Organization ||--o{ Project : contains
    Project ||--o{ Queue : contains
    RetryPolicy ||--o{ Queue : "applies to"
    Queue ||--o{ Job : contains
    Job ||--o{ ScheduledJob : "has schedule"
    Job ||--o{ JobExecution : "has executions"
    Job ||--o{ JobLog : "has logs"
    Job ||--o| DeadLetterQueue : "may enter"
    Worker ||--o{ JobExecution : executes
    Worker ||--o{ WorkerHeartbeat : sends
    JobExecution ||--o{ JobLog : "has logs"

    User {
        string id PK
        string name
        string email UK
        string passwordHash
        datetime createdAt
        datetime updatedAt
        datetime deletedAt
    }

    Organization {
        string id PK
        string name
        string slug UK
        datetime createdAt
        datetime updatedAt
        datetime deletedAt
    }

    OrganizationMember {
        string id PK
        string userId FK
        string organizationId FK
        enum role
    }

    Project {
        string id PK
        string organizationId FK
        string name
        string description
        datetime deletedAt
    }

    Queue {
        string id PK
        string projectId FK
        string retryPolicyId FK
        string name
        int priority
        int concurrencyLimit
        enum status
    }

    RetryPolicy {
        string id PK
        enum strategy
        int maxAttempts
        int baseDelayMs
    }

    Job {
        string id PK
        string queueId FK
        string name
        enum type
        enum status
        int priority
        json payload
        int executionTimeMs
        boolean simulateFailure
        string cronExpression
        datetime runAt
        string batchId
        int attempt
        int maxAttempts
    }

    ScheduledJob {
        string id PK
        string jobId FK
        datetime nextRunAt
        datetime lastRunAt
        boolean active
    }

    JobExecution {
        string id PK
        string jobId FK
        string workerId FK
        int attemptNo
        datetime startedAt
        datetime finishedAt
        int durationMs
        string result
        string errorMessage
    }

    Worker {
        string id PK
        string hostname
        enum status
        int concurrency
        int currentJobs
        datetime startedAt
        datetime lastSeenAt
    }

    WorkerHeartbeat {
        string id PK
        string workerId FK
        datetime createdAt
        int jobsActive
    }

    JobLog {
        string id PK
        string jobId FK
        string executionId FK
        string level
        string message
    }

    DeadLetterQueue {
        string id PK
        string jobId FK UK
        string reason
        int attempts
    }
```
