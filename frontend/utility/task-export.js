const columns = [
  { key: "id", title: "Identificação", width: 16 },
  { key: "title", title: "Tarefa", width: 35 },
  { key: "description", title: "Descrição", width: 45 },
  { key: "employee", title: "Responsável pela execução", width: 27 },
  { key: "status", title: "Situação", width: 20 },
  { key: "priority", title: "Prioridade", width: 13 },
  { key: "date", title: "Data de início prevista", width: 23, type: "date" },
  { key: "time", title: "Início previsto", width: 19, type: "time" },
  { key: "endDate", title: "Data de término prevista", width: 25, type: "date" },
  { key: "endTime", title: "Término previsto", width: 19, type: "time" },
  { key: "startedAt", title: "Início registrado", width: 24, type: "datetime" },
  { key: "completedAt", title: "Conclusão registrada", width: 24, type: "datetime" },
  { key: "location", title: "Local", width: 24 },
  { key: "materials", title: "Materiais necessários", width: 34 },
  { key: "quantities", title: "Quantidades previstas", width: 32 }
];
const requiredColumns = new Set(["id", "title", "employee", "status", "priority", "date", "time"]);
const priorities = { high: "Alta", normal: "Normal", low: "Baixa" };
const statusStyles = {
  green: { background: "E8F4ED", foreground: "24563A" },
  yellow: { background: "FDF3D9", foreground: "644A18" },
  orange: { background: "FDEFE2", foreground: "784422" },
  blue: { background: "E9F0FA", foreground: "2A4E7F" },
  red: { background: "FBE9E6", foreground: "873B34" },
  purple: { background: "F2EAF8", foreground: "654580" }
};
const quantityFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 12 });
const dateFormat = (iso) => iso ? iso.split("-").reverse().join("/") : "";
const calendarTime = (value) => String(value || "").match(/^([01]\d|2[0-3]):[0-5]\d/)?.[0] || "";
const calendarDate = (value) => String(value || "").match(/^\d{4}-\d{2}-\d{2}$/)?.[0] || "";
export const workspaceClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"
});
export const recordedDateTime = (value) => {
  if (!value) return "";
  // Offset-free timestamps are already expressed in the workspace's local time.
  const local = String(value).match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?$/);
  if (local) return `${local[1]} ${local[2]}`;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? workspaceClock.format(date) : "";
};

function countBy(labels) {
  const totals = new Map();
  for (const label of labels.filter(Boolean)) totals.set(label, (totals.get(label) || 0) + 1);
  return [...totals];
}

export function taskReport(tasks, model, statuses, now = new Date()) {
  const generatedAt = workspaceClock.format(now);
  const [today, time] = generatedAt.split(" ");
  const rows = tasks.map((task) => {
    const materials = model.taskMaterials(task);
    const status = Object.hasOwn(statuses, task.status) ? statuses[task.status] : null;
    const endTime = calendarTime(task.endTime);
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      employee: model.employee(task.employeeId)?.name || task.employeeName,
      status: status?.label || "",
      statusStyle: statusStyles[status?.className],
      priority: Object.hasOwn(priorities, task.priority) ? priorities[task.priority] : "",
      date: calendarDate(task.date),
      time: calendarTime(task.time),
      endDate: endTime ? calendarDate(task.date) : "",
      endTime,
      startedAt: recordedDateTime(task.startedAt),
      completedAt: recordedDateTime(task.completedAt),
      location: task.location,
      materials: materials.map((item) => item.name || item.id).join("\n"),
      quantities: materials.filter((item) => item.quantity != null).map((item) =>
        `${item.name || item.id} · ${quantityFormat.format(item.quantity)}${item.unit ? " " + item.unit : ""}`).join("\n")
    };
  });
  const done = tasks.filter((task) => task.status === "done").length;
  const overdue = tasks.filter((task) => {
    const date = calendarDate(task.date);
    const end = calendarTime(task.endTime);
    return date && !["done", "refused", "cancelled"].includes(task.status) &&
      (date < today || (date === today && end && end < time));
  }).length;
  const metrics = [
    ["Total de tarefas", tasks.length],
    ["Concluídas", done],
    ["Pendentes", tasks.filter((task) => ["pending", "accepted"].includes(task.status)).length],
    ["Em andamento", tasks.filter((task) => task.status === "doing").length],
    ["Atrasadas", overdue],
    ["Conclusão", tasks.length ? done / tasks.length : 0, "percent"]
  ];
  const employees = countBy(rows.map((row) => row.employee)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"));
  const months = countBy(rows.map((row) => row.date.slice(0, 7))).sort(([a], [b]) => a.localeCompare(b));
  const charts = [
    { title: "Distribuição por situação", entries: countBy(rows.map((row) => row.status)), type: "column" },
    { title: "Tarefas por responsável", entries: employees, type: "bar" },
    { title: "Tarefas por prioridade", entries: countBy(rows.map((row) => row.priority)), type: "column" },
    { title: "Inícios previstos por mês", entries: months.map(([month, count]) => [month.split("-").reverse().join("/"), count]), type: "line" }
  ].filter((chart) => chart.entries.length >= (chart.type === "line" ? 2 : 1));
  return { columns: columns.filter(({ key }) => requiredColumns.has(key) || rows.some((row) => row[key])), rows, metrics, charts, generatedAt };
}

function displayValue(value, type) {
  if (!value) return value;
  if (type === "date") return dateFormat(value);
  if (type === "datetime") {
    const [date, time] = value.split(" ");
    return `${dateFormat(date)} ${time}`;
  }
  return value;
}

export function taskCsv(report) {
  const cell = (value) => {
    const text = String(value ?? "");
    const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const header = report.columns.map((column) => column.title);
  const rows = report.rows.map((row) => report.columns.map(({ key, type }) => displayValue(row[key], type)));
  return "\ufeff" + [header, ...rows].map((row) => row.map(cell).join(";")).join("\r\n") + "\r\n";
}
