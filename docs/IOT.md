# ESP32 USB serial integration

[Back to PlanIT](../README.md) · [Architecture](ARCHITECTURE.md) · [API](API.md)

## Scope and hardware

The academic design proposes an ESP32 microcontroller, a display and three buttons used to navigate and confirm task actions. The source repository implements the **server side** of the USB serial protocol in [Esp32UsbSerialService.java](../backend/src/main/java/com/joaoribeiro/soldmecapplication/application/service/Esp32UsbSerialService.java). Device linking and connection records are supported by `DispositivoService`. Hardware firmware, pin assignments and a reproducible firmware build are not tracked; the exact assembled board and enclosure must be verified separately.

The device is intended to display a task and its materials, acknowledge receipt and report execution events. It is not a confirmed wireless or remote fleet platform.

## Transport and connection

| Parameter | Server implementation |
| --- | --- |
| Transport | USB serial through jSerialComm |
| Framing | UTF-8 JSON, one object per newline |
| Line settings | 115200 baud, 8 data bits, one stop bit, no parity |
| Discovery | Known USB-UART descriptions; fallback to a single available port |
| Connection cycle | Scheduled every 3 seconds; opens/reconnects as needed |
| Heartbeat/time sync | Approximately every 6 seconds while connected |
| ACK timeout | 10 seconds |
| Maximum send attempts | 5 |
| Device routing | One active serial port and a fixed logical device identifier |

The service waits briefly after opening a port, resets resend state on reconnect, records connection changes, syncs time and sends active daily tasks as well as pending work. It buffers received chunks until a newline is found.

## Message types

| `tipo` | Direction | Meaning |
| --- | --- | --- |
| 0 | Server → device; device → server | Unix time synchronization (seconds) and confirmation |
| 1 | Server → device | Task details and material requirements |
| 2 | Device → server | Acknowledgment of task receipt |
| 3 | Device → server | Start execution |
| 4 | Device → server | Pause execution (server assigns the device pause reason) |
| 5 | Device → server | Defer task by ten minutes per event |
| 6 | Device → server | Complete task |

These type values are **not** the database status identifiers. The following synthetic payloads illustrate the actual server fields (one compact JSON object followed by a newline when sent).

### Time synchronization

```json
{"idPlanit":123456789,"tipo":0,"tempo":1797768000}
```

`tempo` is Unix time in seconds. The receiver's type-0 event is logged as a confirmation.

### Task delivery

```json
{
  "idPlanit": 123456789,
  "idTarefa": 42,
  "tipo": 1,
  "status": 2,
  "titulo": "Inspect equipment",
  "descricao": "Verify the scheduled inspection checklist.",
  "horaFim": "14:30",
  "minutosAdiados": 0,
  "materiais": [
    {"material": "Protective gloves", "quantidade": 2}
  ]
}
```

The serial payload is assembled from the task, material relationships and task history; it includes the device-facing status value (default 2, in progress 3, paused 4, deferred 5). `horaFim` is an HH:mm string or empty; `minutosAdiados` represents cumulative postponement as derived by the server.

### Acknowledgment and execution

```json
{"idPlanit":123456789,"idTarefa":42,"tipo":2}
```

Other execution events use the same envelope with type 3, 4, 5 or 6. The serial handler reads `tipo` and `idTarefa`; the REST DTO separately declares `idPlanit`, `tipo`, `idTarefa` and optional `timestamp`. The serial parser does not use the timestamp to enforce ordering or deduplicate events.

## Delivery versus execution

- **Pending / sending:** work has been queued or is being attempted.
- **Sent:** all bytes were written to the serial port, not proof that the terminal received or displayed them.
- **Received:** type 2 acknowledges the task; pending/sending/sent can become received.
- **In progress:** the operator sends type 3, recording start rather than delivery.
- **Paused:** type 4 records an interruption through the task and pause services.
- **Deferred:** type 5 adds ten minutes; starting a deferred task directly is rejected until proper rescheduling.
- **Completed:** type 6 records completion.
- **Failed / cancelled:** separate application status constants; the current serial send-failure handler stores an error and returns the task to pending instead of assigning failed. Administrative cancellation is not a device event.

## Resend and recovery

The database-backed task queue is read by the scheduled service. The server marks a task as sending, attempts a serial write, records sent on success, and keeps an in-memory send timestamp keyed by task ID. A missing ACK keeps work eligible for retry after the timeout; exhausted attempts record an error and leave work pending until recovery. Connection loss closes the port, clears timestamp state and records disconnection; reconnect resets send attempts for pending work and synchronizes active work.

An ACK guard avoids moving an already advanced task back to received. However, repeated ACKs may still create audit records; repeated execution events (particularly defer) are not protected by a unique message ID. Lost ACKs can cause retransmission and duplicate display unless firmware is idempotent. Device identity is fixed, routing is single-port and incoming events are not independently authenticated by device ID. Serial logging and reconnection behavior should be tested carefully.

The REST endpoints under `/esp32` are separate: time/ping return responses; telemetry and task retrieval are placeholders returning an empty success response. They do not implement a complete remote transport.

## Hardware validation checklist

No connected-device test or firmware build was verified in this documentation revision. Use an isolated development database and a test terminal.

- [ ] Identify board, firmware revision, USB driver, display and controls.
- [ ] Check connection, time sync and handling of split/invalid JSON lines.
- [ ] Verify task display, quantities, ACK, and task history/audit after each event.
- [ ] Interrupt USB during send and after receipt; verify retries and recovery.
- [ ] Repeat ACK/action messages and check stale/out-of-order handling.
- [ ] Test sequential tasks, reconnect, operator association and administrative rescheduling.
- [ ] Confirm physical enclosure fit and validate a representative end-to-end workflow.

## Future work

Publish the firmware and a protocol-version specification; introduce per-device identity and routing, event IDs and idempotency; add integration tests using a serial simulator; establish a reliable delivery/reconciliation strategy and then evaluate secure remote connectivity.
