const hourMs = 3_600_000;
const rateKey = "planit.temporary-labor-rates";
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const money = (reais) => reais == null ? "Não informado" : currency.format(reais);

export function parseRate(value) {
  const input = String(value ?? "").trim();
  if (!input) return null;
  const amount = input.replace(/^R\$\s*/, "");
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(amount)) return NaN;
  const [whole, fraction = ""] = amount.replaceAll(".", "").split(",");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return cents <= 99_999_999_999 ? cents : NaN;
}

export function clearTemporaryRates() {
  try { sessionStorage.removeItem(rateKey); } catch { /* A aba pode ter armazenamento bloqueado. */ }
}

export function openTemporaryRates(owner) {
  try {
    const entry = JSON.parse(sessionStorage.getItem(rateKey));
    if (owner && entry?.owner === owner && Array.isArray(entry.rates)) {
      return new Map(entry.rates.filter(([id, rate]) => typeof id === "string" && Number.isSafeInteger(rate) && rate >= 0));
    }
  } catch { /* Uma configuração bloqueada ou inválida não impede o uso em memória. */ }
  clearTemporaryRates();
  return new Map();
}

export function saveTemporaryRates(model) {
  if (!model.reportRateOwner) return;
  try {
    sessionStorage.setItem(rateKey, JSON.stringify({ owner: model.reportRateOwner, rates: [...model.reportRates] }));
  } catch { /* As tarifas continuam disponíveis em memória. */ }
}

export function plannedMs(task) {
  const minutes = (value) => {
    const match = /^([01]\d|2[0-3]):([0-5]\d)(?::00)?$/.exec(value || "");
    return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
  };
  const duration = minutes(task.endTime) - minutes(task.time);
  return duration > 0 ? duration * 60_000 : null;
}

export function captureExecution(task) {
  const { elapsedMs, pausedMs, status, startedAt, completedAt, employeeId } = task;
  if (!["doing", "paused", "done"].includes(status) || !startedAt || !employeeId ||
      (status === "done" && !completedAt) || !Number.isSafeInteger(elapsedMs) ||
      !Number.isSafeInteger(pausedMs) || elapsedMs < 0 || pausedMs < 0 || pausedMs > elapsedMs) return null;
  return { status, startedAt, completedAt, employeeId, ms: elapsedMs - pausedMs };
}

export function taskCost(task, rate, snapshot) {
  const planned = plannedMs(task);
  const execution = snapshot && ["status", "startedAt", "completedAt", "employeeId"]
    .every((key) => (task[key] ?? null) === (snapshot[key] ?? null)) ? snapshot.ms : null;
  const cost = (ms) => {
    if (ms == null || !Number.isSafeInteger(rate) || rate < 0 || !Number.isSafeInteger(ms * rate)) return null;
    return Math.round(ms * rate / hourMs);
  };
  const estimated = cost(planned);
  const realized = task.status === "done" ? cost(execution) : null;
  const accumulated = ["doing", "paused"].includes(task.status) ? cost(execution) : null;
  return {
    rate: rate == null ? null : rate / 100,
    planned: planned == null ? null : planned / hourMs,
    worked: execution == null ? null : execution / hourMs,
    estimated: estimated == null ? null : estimated / 100,
    realized: realized == null ? null : realized / 100,
    accumulated: accumulated == null ? null : accumulated / 100,
    difference: estimated != null && realized != null ? (realized - estimated) / 100 : null,
    remaining: estimated != null && accumulated != null ? (estimated - accumulated) / 100 : null,
    used: estimated > 0 && accumulated != null ? accumulated / estimated : null
  };
}

export function coveredTotal(rows, key, monetary = false) {
  const values = rows.map((row) => row[key]).filter(Number.isFinite);
  const value = values.reduce((sum, part) => sum + (monetary ? Math.round(part * 100) : part), 0);
  return { value: values.length ? value / (monetary ? 100 : 1) : null, count: values.length };
}

export function canEstimate(model, state) {
  return state.role === "manager" && model.reportIdentity?.role === "manager";
}

export function costFor(model, task) {
  const rate = model.reportIdentity?.role === "manager" ? model.reportRates?.get(task.employeeId) : null;
  return taskCost(task, rate, model.reportExecution?.get(task.id));
}
