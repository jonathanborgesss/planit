# Architecture

[Back to PlanIT](../README.md) · [Installation](INSTALLATION.md) · [API](API.md) · [IoT](IOT.md)

This guide reflects the repository's source, rather than an assumed deployment. Solid lines describe relationships implemented in code; dashed lines mark an external prototype, incomplete interface or proposed improvement. The original Portuguese reports and UML models remain in [documentacao](../documentacao/).

## 1. System overview

```mermaid
flowchart TB
    subgraph Actors
        A["Administrator / manager"]
        B["Operational employee"]
    end
    A --> Web["Browser UI"]
    B --> Web
    Web <-->|HTTP + JSON / JWT| REST["Spring Boot REST API"]
    REST --> Auth["Authentication and permissions"]
    REST --> Service["Business services"]
    Auth --> DB[("SQL Server")]
    Service <-->|JPA + JDBC| DB
    Service <--> Serial["USB serial service"]
    Serial <-.->|"115200 baud"| Terminal["ESP32 terminal prototype"]
    B -.-> Terminal
    Serial -.-> Future["Future: multiple device routing"]
    classDef incomplete stroke-dasharray: 5 4
    class Terminal,Future incomplete
```

The browser and API are separate processes. The API context path is `/api/v1`. The browser's default API URL is configured in [api.js](../frontend/utility/api.js). The device connection belongs to the backend host, not the browser.

## 2. Frontend architecture

```mermaid
flowchart LR
    HTML["Page HTML + Bootstrap"] --> Init["Page initializer"]
    Init --> Controller["Controllers"]
    Controller <--> View["Views and dialogs"]
    Controller <--> Model["Domain / workspace models"]
    Model <--> Store["Workspace storage"]
    Model <--> Client["Shared REST API client"]
    Init <--> Client
    Client <-->|HTTP JSON| API["Backend"]
    Model --> Reports["Report / export utilities"]
```

The plural module names mirror the Portuguese UI: `tarefas` (tasks), `funcionarios` (employees), `materiais` (materials), `dispositivos` (devices), `cronograma` (schedule), `solicitacoes` (requests), `registros` (records), `preferencias` (preferences). Page-specific entry points load shared workspace dependencies. Some UI state and compatibility data use browser storage; this is not a substitute for shared relational persistence.

## 3. Backend architecture

```mermaid
flowchart TB
    Client["HTTP client"] --> Filter["Security filter chain / JWT"]
    Filter --> Controllers["web.controller"]
    Controllers --> DTO["web.dto / validation"]
    Controllers --> Services["application.service"]
    Services --> Domain["domain.model / domain.service"]
    Services --> Repo["domain.repository / JPA"]
    Services --> JDBC["JdbcTemplate / T-SQL procedures"]
    Repo --> DB[("SQL Server")]
    JDBC --> DB
    Services --> Audit["Audit service"]
    Audit --> Repo
    Serial["Esp32UsbSerialService"] --> Services
```

The Java package is `com.joaoribeiro.soldmecapplication`. Controllers accept and return DTOs; application services enforce business behavior; domain entities map tables; repository interfaces handle persistence. Infrastructure includes JWT handling, authenticated-user resolution, session context and secret sanitization. Some services rely on database procedures, so the SQL Server schema is an installation prerequisite.

## 4. Database model

The following is a conceptual relationship diagram based on entities, identifiers and repository queries, **not an authoritative DDL or FK specification**.

```mermaid
erDiagram
    EMPLOYEE ||--o{ TASK : assigned
    TASK_STATUS ||--o{ TASK : classifies
    PRIORITY ||--o{ TASK : categorizes
    TASK ||--o{ TASK_HISTORY : records
    TASK ||--o{ TASK_PAUSE : includes
    PAUSE_REASON ||--o{ TASK_PAUSE : explains
    TASK ||--o{ TASK_MATERIAL : requires
    MATERIAL ||--o{ TASK_MATERIAL : specified
    DEVICE ||--o{ DEVICE_LINK : has
    EMPLOYEE ||--o{ DEVICE_LINK : assigned
    SCHEDULE_EVENT ||--o{ EVENT_PARTICIPANT : includes
    EMPLOYEE ||--o{ EVENT_PARTICIPANT : attends
    STOCK_RECEIPT ||--o{ RECEIPT_ITEM : contains
    MATERIAL ||--o{ RECEIPT_ITEM : item
    MATERIAL ||--o{ STOCK_MOVEMENT : tracks
    REQUEST ||--o{ REQUEST_MESSAGE : includes
    EMPLOYEE ||--o{ EMPLOYEE_PERMISSION : assigned
    PERMISSION ||--o{ EMPLOYEE_PERMISSION : grants
```

Other model groups include company/department/job, users and profiles, employee shifts and exceptions, vacations, holidays, overtime, wage history and audit details. Hibernate schema generation is disabled (`ddl-auto: none`) and Flyway is configured off; versioned SQL migrations are missing from the tracked source. The diagram intentionally does not claim a complete physical schema.

## 5. Authentication and authorization

```mermaid
sequenceDiagram
    actor User
    participant UI as Browser login
    participant Auth as AuthController
    participant Service as Authentication service
    participant DB as SQL Server
    participant API as Protected API
    User->>UI: Enter credentials
    UI->>Auth: POST /auth/authenticate
    Auth->>Service: Validate credentials
    Service->>DB: Find account and access context
    DB-->>Service: Account and permissions
    Service-->>UI: JWT and role information
    UI->>API: Authorization: Bearer JWT
    API->>API: JwtAuthFilter and service permission checks
    API-->>UI: Resource or access error
```

Spring Security allows authentication, registration, preflight and OpenAPI routes without authentication; other routes require an authenticated user. The frontend maps roles to manager or employee views, and backend services have permission and scope checks. UI hiding is not an authorization boundary. Tokens are stored in browser session/local storage; production security hardening must review storage, CORS, secrets and access enforcement.

## 6. Task lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending: assignment
    Pending --> Sending: queued for USB
    Sending --> Sent: bytes written
    Sending --> Pending: send failure recorded
    Sent --> Sending: ACK timeout and retry
    Sent --> Received: device ACK
    Received --> InProgress: execution starts
    InProgress --> Paused: pause event
    Paused --> InProgress: resume
    Received --> Deferred: defer event
    Deferred --> Pending: reschedule
    InProgress --> Completed: completion
    Pending --> Cancelled: administrative cancellation
    Sent --> Pending: retry limit recorded
```

This is the typical serial and web lifecycle, not an exhaustive list of permitted transitions. In the current implementation, a send failure or exhausted retry limit records an error and returns work to Pending rather than setting Failed; reconnect clears attempts for eligible tasks. Actual transitions are governed by `TarefaService` and its persistence procedures. The task status constants are pending (1), sending (2), sent (3), received (4), in progress (5), paused (6), deferred (7), completed (8), failed (9), cancelled (10). They differ from serial message type values.

## 7. IoT communication flow

```mermaid
flowchart LR
    DB[("Pending work in SQL Server")] --> Poll["Scheduled serial worker"]
    Poll --> Sync["Time and daily tasks"]
    Poll --> Tx["Task JSON"]
    Sync -.-> Device["ESP32 prototype"]
    Tx -.-> Device
    Device -.-> RX["Incoming JSON lines"]
    RX --> Task["Task service and status history"]
    Task --> DB
    RX --> Audit["Audit records"]
    Poll --> Retry["Timeout / resend / failure"]
    Retry --> DB
    classDef prototype stroke-dasharray: 5 4
    class Device prototype
```

The separate ESP32 REST controller exposes a ping/time response and placeholder telemetry/task routes. Do not interpret it as a working remote IoT API.

## 8. ESP32 integration sequence

```mermaid
sequenceDiagram
    participant DB as SQL Server
    participant S as Serial service
    participant E as ESP32 (prototype)
    S->>S: Discover and open serial port
    S-->>E: Type 0 time synchronization
    S->>DB: Read pending tasks
    DB-->>S: Task and materials
    S-->>E: Type 1 task payload
    S->>DB: Mark sent after write
    alt ACK arrives
        E-->>S: Type 2 receipt confirmation
        S->>DB: Mark received and audit
        E-->>S: Type 3/4/5/6 execution event
        S->>DB: Update task / history
    else ACK missing
        S->>S: Wait for timeout and retry
        S->>DB: Record error and return to pending after attempt limit
    end
```

Dashed message arrows cross the external firmware boundary. See [IOT.md](IOT.md) for payloads and limitations.
