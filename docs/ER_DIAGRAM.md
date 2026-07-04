# Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ OrganizationMember : has
    Organization ||--o{ OrganizationMember : has
    Organization ||--o{ Project : contains
    Project ||--o{ Queue : contains
    RetryPolicy ||--o{ Queue : applies_to
    Queue ||--o{ Job : contains
    Job ||--o| ScheduledJob : has_schedule
    Job ||--o{ JobExecution : has_executions
    Job ||--o{ JobLog : has_logs
    Job ||--o| DeadLetterQueue : enters
    Worker ||--o{ JobExecution : executes
    Worker ||--o{ WorkerHeartbeat : sends
    JobExecution ||--o{ JobLog : generates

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
        string role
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
        string status
    }

    RetryPolicy {
        string id PK
        string strategy
        int maxAttempts
        int baseDelayMs
    }

    Job {
        string id PK
        string queueId FK
        string name
        string type
        string status
        int priority
        string payload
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
        string status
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
        string jobId FK
        string reason
        int attempts
    }
```