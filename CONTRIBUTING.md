# Contributing to PlanIT

Thank you for considering a contribution. PlanIT is an academic web and industrial IoT prototype connecting operational planning and field execution. Small, well-tested improvements to installation, documentation, authorization and reliability are especially helpful.

## Before you begin

Read the [README](README.md), [installation guide](docs/INSTALLATION.md) and [architecture](docs/ARCHITECTURE.md). The project uses Java 21, Spring Boot, SQL Server, a static JavaScript frontend and Node.js test scripts. The database schema and device firmware are not yet tracked; contact maintainers for an authorized isolated development schema. Do not use company records or production credentials. A hardware device is not required for ordinary code contributions.

## Development workflow

1. Review [issues](https://github.com/jonathanborgesss/planit/issues) for existing reports. Open a discussion for broad architectural or database changes.
2. Fork the repository on GitHub and clone your fork. Configure the local development environment as described in the installation guide.
3. Create a focused branch from the current main branch.

```bash
git clone https://github.com/YOUR-USERNAME/planit.git
cd planit
git remote add upstream https://github.com/jonathanborgesss/planit.git
git fetch upstream
git switch -c fix/task-permission upstream/main
```

Use names such as `feat/task-filters`, `fix/device-reconnect`, `docs/setup` or `test/serial-ack`.

4. Make the smallest coherent change. Run relevant checks, document limitations and inspect your diff.
5. Commit with a descriptive Conventional Commit message, for example `fix(tasks): validate pause permission` or `docs(iot): clarify acknowledgment timeout`.
6. Push to your fork and open a pull request against the upstream default branch.

## Coding guidelines

- Preserve the existing architecture and naming conventions; use UTF-8, clear names and consistent formatting.
- Keep frontend responsibilities in the appropriate page controller, model, view, utility or DAO. Reuse the shared API client and existing Bootstrap/tokens; preserve keyboard and responsive behavior.
- Do not introduce a new framework, build tool or dependency without a clear need.
- Keep backend REST controllers thin, business rules in application/domain services, validated DTOs at HTTP boundaries and persistence in repositories or dedicated database operations.
- Enforce authorization and employee scope in backend logic, not only in the UI. Cover denied-access cases with tests.
- Preserve task history and stock movement semantics; distinguish time planned, sent, received and executed.
- Never log credentials, JWTs, personal data or unredacted request bodies.
- Retain the Portuguese domain naming in existing code unless a migration is explicitly agreed; write new public documentation in English.

## Database changes

The live configuration uses SQL Server and expects an external schema. Flyway dependencies exist but migrations are disabled and absent from tracked source. Coordinate any proposed schema changes with the maintainers; include a versioned, reviewed SQL change and explain required reference data, compatibility, rollback/recovery and effects on procedures. Test on an isolated database. Do not enable Flyway or destructive schema generation against existing data without review.

## Testing

From the repository root:

```bash
node --test tests/*.cjs tests/*.mjs
```

From backend/:

```bash
./mvnw test
```

Use `.\mvnw.cmd test` in Windows PowerShell. The Spring context test requires access to isolated SQL Server setup. See [verification notes](docs/INSTALLATION.md#verification-notes) for the current results, including the resolved permission regression. Report new failures and distinguish them from environment limitations. For device changes include payload tests, lost/duplicate acknowledgment cases, reconnect behavior and hardware validation evidence when available.

For documentation, check links, spelling and accuracy against the source. For visual changes include screenshots from the real local application with synthetic data only.

## Issues and pull requests

- Bug reports: provide observed versus expected behavior, reproduction steps, environment and a sanitized log or screenshot.
- Feature requests: describe the operational problem, affected user and proposed behavior, alternatives and scope.
- Pull requests: link the relevant issue (if any), summarize changes, state test results and identify database, permission, UI or hardware implications. Note any unverified behavior.
- Reviewers should check correctness, privacy, access control, compatibility, coverage, maintainability and documentation before merge.

By contributing, you agree that original contributions may be distributed under the repository's [MIT License](LICENSE); only submit material you are authorized to share. Third-party license notices must be preserved. Do not attach internal Soldmec documents or customer data to issues or pull requests.
