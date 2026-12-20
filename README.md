<p align="center">
  <img src="frontend/assets/images/planit-symbol.png" width="76" alt="PlanIT logo" />
</p>
<h1 align="center">PlanIT</h1>
<p align="center"><strong>Connect operational planning with work in the field.</strong></p>
<p align="center">A full-stack task management and industrial IoT prototype for scheduling work, coordinating employees and materials, and recording execution through ESP32 integration.</p>
<p align="center">
  <img alt="Java 21" src="https://img.shields.io/badge/Java-21-ED8B00?style=flat-square" />
  <img alt="Spring Boot 3.5" src="https://img.shields.io/badge/Spring_Boot-3.5-6DB33F?style=flat-square" />
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square" />
  <img alt="SQL Server" src="https://img.shields.io/badge/SQL_Server-database-CC2927?style=flat-square" />
  <img alt="ESP32" src="https://img.shields.io/badge/ESP32-USB_serial-555555?style=flat-square" />
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/License-MIT-107C10?style=flat-square" /></a>
</p>
<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#key-features">Features</a> ·
  <a href="#system-architecture">Architecture</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="ROADMAP.md">Roadmap</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

## Overview

PlanIT originated in an academic extension project at Fatec Cruzeiro – Prof. Waldomiro May in São Paulo, Brazil. It brings together a management web interface, a Java REST API, a relational database, and a server-side USB serial integration for a proposed ESP32 field terminal.

### The problem

Engineering teams often work at customer facilities, away from the people who plan their activities. Knowing that a task was assigned does not establish that its instructions arrived, that work started, or that it was completed. Materials, deadlines and interruptions also need to be tracked without confusing planned and actual execution.

### Our approach

PlanIT lets managers assign and schedule work, specify material requirements and follow task history. Employees can view their assigned activities and interact with the platform according to their permissions. A prototype hardware integration provides a separate channel for acknowledging and recording task events.

### Soldmec collaboration

The academic documentation records a practical operational need identified in collaboration with Soldmec, an engineering company whose teams provide services at clients' facilities. This collaboration informed requirements, domain modelling and the proposed hardware interface.

The intended benefits are clearer task instructions, traceable execution and better coordination between management and the field. The web platform and server-side serial protocol exist in source; validation with physical hardware and broader deployment remain open. No production adoption, commercial outcome or measured efficiency improvement is claimed.

The distinction between planning, delivery and execution could also be useful to other field-service and industrial maintenance teams. The [original academic documents and UML models](documentacao/) preserve the project's educational context.

## Key features

| Area | Capabilities present in the repository |
| --- | --- |
| Tasks | Assignment, priority, planned dates and times, required materials, history, pause and resume, cancellation and rescheduling |
| Scheduling | Calendar appointments, participants, work schedules, exceptions, overtime and employee operational state |
| Workforce | Employee records, manager and operational access, configurable permissions, individual scope checks |
| Materials and inventory | Material catalog, fiscal stock receipt validation, stock movements, receipt reversal, task material availability |
| Devices | Connection status, employee association, USB serial monitoring and reconnect attempts |
| Requests | General requests, messages and status tracking through the API |
| Reports | Dashboard indicators, task CSV/XLSX exports, PDF report utilities and labor-cost calculations |
| Traceability | Task history, audit records with actor and origin, preferences and profile |
| Authentication | JWT-based authentication, BCrypt password hashing and backend permission checks |

These are source-level capabilities, not a certification that every workflow has been tested end to end. The current interface is in Brazilian Portuguese.

## Screenshots

See the [real screenshot gallery and capture status](docs/SCREENSHOTS.md). Authenticated screens require a working development database and an authorized test account.

## System architecture

```mermaid
flowchart LR
    M["Manager / administrator"] --> UI["Web interface"]
    E["Employee"] --> UI
    UI <-->|REST / JSON + JWT| API["Spring Boot API"]
    API <-->|JPA / SQL procedures| DB[("SQL Server")]
    API <--> SERIAL["Serial integration"]
    SERIAL <-.->|USB / JSON| ESP["ESP32 field terminal"]
    E -.-> ESP
    classDef prototype stroke-dasharray: 5 4
    class ESP prototype
```

Solid connections describe source-level web and server components; dashed connections indicate the hardware boundary with validation pending. The backend separates REST controllers, application services, domain models and persistence repositories. The SQL Server schema is expected to exist externally.

Read the [architecture guide](docs/ARCHITECTURE.md) for detailed frontend, backend, database, authentication, task lifecycle and messaging diagrams.

### IoT integration

The server uses jSerialComm to manage a USB serial connection, send task and time-sync messages, process acknowledgments and record execution events. This is a direct connection to the computer running the backend, not an internet-connected device fleet. The firmware is not included in the repository.

See the [IoT protocol and limitations](docs/IOT.md), including message examples, retry behavior and physical validation requirements.

## Technology stack

| Layer | Technologies verified in source |
| --- | --- |
| Web | HTML5, CSS3, JavaScript, Bootstrap 5.3.8, fflate |
| API | Java 21, Spring Boot 3.5.0, Spring MVC, Bean Validation, Jackson |
| Access | Spring Security, JJWT 0.12.6, BCrypt |
| Persistence | Spring Data JPA, Hibernate, SQL Server JDBC, JDBC template and T-SQL procedures |
| Integration | ESP32 USB serial via jSerialComm 2.11.0 |
| Tooling | Maven Wrapper, springdoc-openapi 2.8.8, JUnit/Mockito, Node.js test runner |
| Configuration | Flyway dependencies and Docker files are present; migrations are not tracked, Flyway is disabled, and Compose currently targets PostgreSQL instead of SQL Server |

MapStruct and Spring Cloud OpenFeign are also declared in the Maven project. Dependency declarations alone do not establish operational use.

## Project structure

```text
planit/
├── backend/           Java API, Maven configuration and backend tests
├── frontend/          Static web app, MVC modules, assets and API client
│   ├── controller/
│   ├── model/
│   ├── view/
│   ├── utility/
│   └── assets/
├── documentacao/      Original academic reports and UML models
├── tests/             JavaScript regression and export tests
├── scripts/           Local frontend development server
├── docs/              English technical documentation
├── .github/           Issue and pull request templates
├── CONTRIBUTING.md
├── ROADMAP.md
└── LICENSE
```

## Getting started

### Prerequisites

- JDK 21 and the included Maven Wrapper (dependencies require network access on first use).
- Microsoft SQL Server with an initialized PlanIT schema, reference data and required stored procedures.
- Node.js 22 or newer recommended for running the JavaScript tests.
- A modern browser and Node.js for the included static-file server (or an equivalent HTTP server).
- Optional: an ESP32 with compatible firmware and a USB data connection.

### Installation and environment

```bash
git clone https://github.com/jonathanborgesss/planit.git
cd planit
```

The backend expects SQL Server and a JWT signing secret. The repository **does not currently contain a reproducible schema bootstrap or Flyway migration set**; creating an empty database is insufficient. Obtain an authorized development-only schema from the maintainers. Never use production data for local testing.

See the [installation guide](docs/INSTALLATION.md) for environment variables, database setup, commands and troubleshooting.

### Run the backend

After configuring the development database and environment:

```bash
cd backend
./mvnw spring-boot:run
```

On Windows PowerShell, use `.\mvnw.cmd spring-boot:run` from `backend/`.

### Run the frontend

From the repository root, use the dependency-free Node.js development server:

```bash
node scripts/serve-frontend.cjs
```

Open <http://127.0.0.1:5500/>. The frontend's API client uses `http://localhost:8080/api/v1`; start the backend at that address for authenticated flows.

### API documentation

With the backend running, Swagger UI is available at <http://localhost:8080/api/v1/swagger-ui/index.html> and the OpenAPI description at <http://localhost:8080/api/v1/v3/api-docs>. See the [API reference](docs/API.md).

### Automated testing

From the root:

```bash
node --test tests/*.cjs tests/*.mjs
```

From `backend/`, use `./mvnw test` (Windows: `.\mvnw.cmd test`). The Spring context test requires a compatible isolated database; focused service tests use mocks. The latest local frontend check passed all five test-runner entries. Java compilation/test execution remains blocked by local environment limitations. See [verification notes](docs/INSTALLATION.md#verification-notes) for details.

## Development roadmap

| Phase | Current focus |
| --- | --- |
| Core platform | Source modules exist; reproducible database setup remains a priority |
| IoT integration | Server-side protocol exists; hardware validation and multi-device support remain open |
| Reliability and quality | Regression tests, permission consistency and error recovery |
| Production readiness | CI, configuration alignment, secrets, deployment and monitoring |
| Future | Improved mobile workflows, internationalization and additional hardware integrations |

The [full roadmap](ROADMAP.md) distinguishes implemented work, verification gaps and proposed improvements.

## Contributing

Contributions that improve reproducibility, tests and documentation are particularly valuable. Start with the [contribution guide](CONTRIBUTING.md), check existing [issues](https://github.com/jonathanborgesss/planit/issues), and open a focused pull request for review.

## Development team

| Contributor | Academic context |
| --- | --- |
| João Gabriel Vasques Ribeiro | Analysis and Systems Development |
| João Gustavo dos Santos | Analysis and Systems Development |
| Jonathan Renan Borges | Analysis and Systems Development |

Developed during the fourth semester of Analysis and Systems Development (ADS) at Fatec Cruzeiro – Prof. Waldomiro May, Cruzeiro, São Paulo, Brazil.

## License

Original PlanIT software is licensed under the [MIT License](LICENSE). Third-party components retain their own licenses and notices, including vendored Bootstrap and [fflate](frontend/assets/vendor/fflate/LICENSE).

## Acknowledgments

Thanks to Fatec Cruzeiro and the Soldmec collaboration for providing the academic and practical context, and to the open-source communities behind the technology stack.
