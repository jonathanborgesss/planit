# REST API reference

[Back to PlanIT](../README.md) · [Installation](INSTALLATION.md) · [Architecture](ARCHITECTURE.md)

Base URL: `http://localhost:8080/api/v1`. Swagger UI: <http://localhost:8080/api/v1/swagger-ui/index.html>. OpenAPI JSON: <http://localhost:8080/api/v1/v3/api-docs>.

Route names are in Portuguese where the source uses Portuguese domain terminology. This overview is based on controller annotations. Use Swagger and the corresponding DTO classes for precise schema, query parameters and response codes. Unless publicly permitted by Spring Security, requests require a valid Bearer JWT and service-level permissions.

## Authentication

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /auth/authenticate | Authenticate and obtain JWT |
| POST | /auth/register | Registration |
| GET | /auth/me | Current user and session |
| POST | /auth/logout | Logout and audit |
| POST | /auth/reset-password | Password maintenance, subject to service access rules |

Example request body for authentication (placeholders, not credentials):

```json
{"username":"<development-account>","password":"<development-password>"}
```

Pass `Authorization: Bearer <token>` to protected endpoints. User creation at `POST /user/create` has an admin role annotation.

## Tasks, planning and workforce

| Methods | Path | Purpose |
| --- | --- | --- |
| GET, POST | /tarefas | List/create tasks |
| GET, PUT, DELETE | /tarefas/{idOuCodigo} | Read/update/cancel or delete task |
| GET | /tarefas/motivos-pausa | Pause reason catalog |
| POST | /tarefas/{idOuCodigo}/pausar | Pause |
| POST | /tarefas/{idOuCodigo}/retomar | Resume |
| GET | /tarefas/{idOuCodigo}/pausas | Pause history |
| GET, POST | /cronograma | List/create schedule events |
| GET, PUT, DELETE | /cronograma/{id} | Event details/update/delete |
| GET, POST | /funcionarios | List/create employees |
| GET, PUT, DELETE | /funcionarios/{idOuMatricula} | Employee details/update/deactivate |
| GET, POST | /jornadas/horarios | Work schedules |
| GET | /jornadas/funcionarios/{idFuncionario}/dia, /resumo, /periodo, /estado | Daily and period data, operational state (each suffix shares the employee prefix) |
| GET, POST | /jornadas/funcionarios/{idFuncionario}/escala-padrao and /excecoes | Default shift and exceptions (each suffix shares the employee prefix) |
| DELETE | /jornadas/excecoes/{idExcecao} | Remove exception |
| POST | /jornadas/funcionarios/{idFuncionario}/horas-extras | Overtime |
| GET, POST | /jornadas/funcionarios/{idFuncionario}/salario | Wage data |

## Materials, inventory and requests

| Methods | Path | Purpose |
| --- | --- | --- |
| GET, POST | /materiais | List/create catalog entries |
| GET, PUT, DELETE | /materiais/{idOuCodigo} | Material details/update/delete |
| GET, POST | /remessas | List/register stock receipts |
| GET | /remessas/{id} | Receipt details |
| POST | /remessas/{id}/estorno | Reverse receipt |
| GET | /remessas/movimentacoes | Stock movements |
| GET | /tarefas/{idTarefa}/materiais-status | Material availability for task |
| GET, POST | /solicitacoes-gerais | List/create requests |
| GET | /solicitacoes-gerais/{id} | Request details |
| POST | /solicitacoes-gerais/{id}/mensagens | Add message |
| PUT | /solicitacoes-gerais/{id}/status | Change status |

## Devices and IoT

| Methods | Path | Purpose |
| --- | --- | --- |
| GET | /dispositivos, /dispositivos/status | Device list and connection status |
| POST | /dispositivos/reconectar | Request reconnection |
| POST | /dispositivos/{idDispositivo}/vincular/{idFuncionario} | Associate employee |
| DELETE | /dispositivos/{idDispositivo}/vincular | Remove association |
| GET | /esp32/ping | Response for connectivity check |
| GET | /esp32/tempo/{idPlanit} | Time response |
| POST | /esp32/telemetria | Placeholder: validates payload when provided, returns empty success |
| GET | /esp32/tarefa/{idPlanit} | Placeholder: empty success response |

Operational task delivery uses USB serial, not the placeholder REST routes. See [IoT](IOT.md).

## Permissions, preferences and audit

| Methods | Path | Purpose |
| --- | --- | --- |
| GET | /permissoes/catalogo, /permissoes/minhas | Permission catalog and current effective permissions |
| GET, PUT | /permissoes/funcionarios/{idFuncionario} | Employee permissions |
| GET, PUT | /profile | User profile |
| GET | /usuarios/preferencias | Preferences |
| PUT | /usuarios/preferencias/modo-desenvolvedor | Developer mode preference |
| GET | /auditoria | Audit records |

Validation errors are represented by the API's error handling layer. Do not assume every route is accessible to every authenticated role. Use test accounts and validate access boundaries rather than relying on hidden UI controls.
