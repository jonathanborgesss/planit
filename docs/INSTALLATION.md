# Local installation

[Back to PlanIT](../README.md) · [API](API.md) · [Contributing](../CONTRIBUTING.md)

## Prerequisites and checkout

Install JDK 21 (set JAVA_HOME), Git, a modern browser, and Node.js 22+ for the included frontend server and tests. Use a dedicated Microsoft SQL Server development instance/database. The backend's Maven Wrapper downloads its configured Maven distribution and dependencies when needed.

```bash
git clone https://github.com/jonathanborgesss/planit.git
cd planit
```

## Database setup: current prerequisite

The tracked application configuration uses Microsoft SQL Server, `dbo` entities, Hibernate `ddl-auto: none` and disabled Flyway. The POM declares Flyway SQL Server support, but no migration files or complete initialization SQL are tracked. Obtain an approved schema-only development copy (tables, reference catalogs, procedures and constraints) from the maintainers. Do not restore customer or production records.

Create a development database and an appropriately scoped database user, then apply the approved schema using your SQL Server tools. Verify reference data for statuses, priorities, permissions, pause reasons and any required company or account bootstrap. A blank database does not suffice. Never expose credentials in screenshots, issues, commits or console excerpts.

## Environment variables

Set the variables in the shell that runs the backend. The actual configuration is [application.yml](../backend/src/main/resources/application.yml).

| Variable | Purpose |
| --- | --- |
| DB_HOST | SQL Server host; default localhost |
| DB_PORT | SQL Server port; default 1433 |
| DB_NAME | Database name; default SoldMec; choose a dedicated development DB |
| DB_USER | Database login |
| DB_PASSWORD | Database password |
| JWT_SECRET | Application signing secret, use a strong random value of at least 32 bytes |
| SPRING_DATASOURCE_URL | Optional override for the complete JDBC URL |

The default JDBC URL enables encryption and trusts the server certificate for local setup. Review certificate verification for any real deployment. The current tracked configuration includes fallback credential values. Treat them as development-only, rotate them if they have been used outside development, and remove sensitive defaults through a separately reviewed security change.

### Windows PowerShell

```powershell
cd backend
$env:DB_HOST = "localhost"
$env:DB_PORT = "1433"
$env:DB_NAME = "PlanITDev"
$env:DB_USER = "<development-login>"
$env:DB_PASSWORD = "<development-password>"
$env:JWT_SECRET = "<strong-random-development-secret>"
.\mvnw.cmd spring-boot:run
```

Replace the placeholders with your own local values; do not copy them into the repository.

### Linux/macOS (bash)

```bash
cd backend
export DB_HOST=localhost
export DB_PORT=1433
export DB_NAME=PlanITDev
export DB_USER='<development-login>'
export DB_PASSWORD='<development-password>'
export JWT_SECRET='<strong-random-development-secret>'
./mvnw spring-boot:run
```

The API listens on port 8080 under `/api/v1`. Check <http://localhost:8080/api/v1/swagger-ui/index.html> when initialization completes.

## Frontend

In a second terminal, from the repository root, start the included dependency-free Node.js HTTP server:

```bash
node scripts/serve-frontend.cjs
```

Open <http://127.0.0.1:5500/>. The server binds to loopback and serves only frontend/. Set PLANIT_FRONTEND_PORT to override port 5500. A static server from an editor is also suitable. Direct file URLs are discouraged because page modules and assets depend on normal HTTP origins. The API location is currently hardcoded in `frontend/utility/api.js` (localhost:8080). Sign in with an authorized account provisioned in the isolated development database.

## Docker status

The Dockerfile expects the packaged backend JAR from Maven. The Compose file, override and start-dev.sh target PostgreSQL, while current Java configuration, JDBC driver, SQL syntax and procedures target SQL Server. Do not use the current Compose setup as a supported installation path. Align the container environment with SQL Server and add schema provisioning before documenting it as reproducible.

## Tests

Root:

```bash
node --test tests/*.cjs tests/*.mjs
```

Backend (from backend/):

```bash
./mvnw test
```

Windows: `.\mvnw.cmd test`. Run Spring context tests only with isolated SQL Server settings, because startup can access persistence and initialize serial monitoring. Focused mock-based tests can be selected using Maven's test property after dependencies are available.

### Verification notes

Local verification on December 20, 2026 (baseline commit 5fcbf67, with the current working-tree fix):

- Node.js 24.19.0: all 5 test runner entries passed. The previous workspace permission failure is fixed: action permissions now require their declared prerequisite areas. Additional assertions cover delegated actions and explicit backend permission denial. The existing calendar assertions now await the asynchronous save operation; their expected results are unchanged.
- The static frontend server was tested: root, login HTML, login CSS, logo and API JavaScript returned HTTP 200 with the appropriate media types; an absent path returned 404.
- JDK 21.0.12.1 was available. A temporary copy of the populated Maven cache resolved the project's offline dependencies and progressed to Java compilation. The compiler encountered Windows file-access errors closing JAR archives, including SnakeYAML and Spring Boot's test starter. Normal Maven test execution remained blocked. A separate temporary compilation attempt using the 132 extracted dependency archives also failed to resolve classpath classes; no Java test was counted as executed.
- SQL Server was running, but local client connection attempts failed at the encryption/security-provider layer before authentication. The source lacks tracked SQL Server schema setup and firmware. No real database records were accessed or modified.

These observations describe local checks, not an assertion about all environments or a release quality badge.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| API unavailable | Java process, port 8080, startup log, SQL Server initialization |
| Login fails | Account provisioning, API URL and response; never share a password or token |
| SQL errors | Approved matching schema, stored procedures, reference data, DB connection and permissions |
| Maven wrapper fails | JDK/JAVA_HOME, Maven cache access, network access to artifact repositories |
| Device offline | USB data cable and driver, correct serial port, compatible firmware; see [IoT](IOT.md) |
