# Screenshot gallery

[Back to PlanIT](../README.md)

Screenshots should show the actual local application at 100% zoom (prefer 1600×900 or 1920×1080) using an isolated database with demonstration records. Do not include credentials, company-sensitive data, tokens or browser developer tools.

## Capture status

The public login page can be served without authentication. Authenticated screens require the backend, an initialized SQL Server development schema and a development account. Backend startup and the required schema were not verified during this review. The public login URL returned HTTP 200 when served locally. Chrome and Brave headless captures both failed to initialize their GPU processes in the local environment. Browser automation and the desktop capture helper were also unavailable. SQL Server connection attempts using the local client failed before authentication, so no development database or test account could be provisioned. No browser or operating-system security settings were changed. No synthetic or mocked interface screenshots are included.

| View | Status |
| --- | --- |
| Login (desktop/mobile) | Static page served (HTTP 200); capture blocked by browser environment |
| Dashboard, tasks and task creation | Pending authenticated development session |
| Schedule, employee management | Pending authenticated development session |
| Materials, inventory, device management | Pending authenticated development session |
| Requests, exports/reports, audit logs | Pending authenticated development session |
| Preferences, dark mode, authenticated mobile layout | Pending authenticated development session |

After real captures are inspected for sensitive information, place them under `docs/assets/screenshots/` and link them here.
