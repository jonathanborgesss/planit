# PlanIT development roadmap

[Back to PlanIT](README.md) · [Contributing](CONTRIBUTING.md)

Checked items indicate functionality present in source, not necessarily end-to-end validation. Unchecked items are outstanding, and future proposals are not committed release dates.

## Phase 1 — Core platform

Implemented at source level:

- [x] Account authentication and JWT-based access.
- [x] Employee management and permission catalogue.
- [x] Task assignment, history, priority, materials and lifecycle.
- [x] Scheduling, appointments and employee working schedules.
- [x] Material catalog, stock receipts, movements and reversal.
- [x] General requests with messages and status.
- [x] Dashboard indicators and task report/export utilities.
- [x] Relational domain model and SQL Server persistence code.

Outstanding:

- [ ] Deliver a repeatable, license-cleared SQL Server schema/bootstrap with reference data and stored procedures.
- [ ] Verify all workflows against a fresh, isolated database.
- [ ] Review frontend workspace state versus backend persistence.

## Phase 2 — IoT integration

Implemented server-side prototype:

- [x] USB serial port discovery and connection monitoring.
- [x] JSON task delivery with material quantities.
- [x] Acknowledgment and execution event processing.
- [x] Time synchronization and active daily task synchronization.
- [x] Timeout, resend attempt tracking and reconnect handling.
- [x] Logical device association and audit tracking.

Outstanding:

- [ ] Publish reproducible firmware and board/enclosure instructions.
- [ ] Confirm device behavior with bench and representative workflow tests.
- [ ] Handle duplicate and out-of-order events with unique message IDs.
- [ ] Introduce per-device identity, queues and multiple device support.
- [ ] Implement or explicitly retire incomplete ESP32 REST routes.

## Phase 3 — Reliability and quality

- [x] Add Java service/unit tests and JavaScript regression/export tests.
- [x] Document architecture, API and serial protocol.
- [x] Resolve the frontend permission regression and cover prerequisite checks in regression tests.
- [ ] Make backend tests reproducible in a clean development environment.
- [ ] Add end-to-end and serial-simulator integration tests.
- [ ] Strengthen error handling, authorization and data consistency.
- [ ] Audit accessibility, keyboard navigation and responsive behavior.
- [ ] Profile performance with realistic, non-sensitive data.

## Phase 4 — Production readiness

- [ ] Add CI for JavaScript and Java checks.
- [ ] Align Docker Compose with SQL Server and provision schema.
- [ ] Externalize environment-specific configuration, secrets and frontend API origin.
- [ ] Review CORS, certificate validation, password flows and token storage.
- [ ] Document deployment, logs, monitoring, backup and restore.
- [ ] Validate recovery and operational security before production use.

## Phase 5 — Future improvements

Candidate enhancements, subject to maintainer review:

- [ ] Improve mobile workflows and accessibility for field use.
- [ ] Explore real-time notifications.
- [ ] Explore advanced analytics and operational reporting.
- [ ] Add internationalization for the application interface.
- [ ] Evaluate secure remote connectivity and additional hardware integrations.
- [ ] Welcome external contributions with reproducible development tooling.

Prioritize schema reproducibility, current failing tests and physical validation before expanding the feature set.
