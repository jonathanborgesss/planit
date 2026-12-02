import { taskReport, recordedDateTime, workspaceClock } from "./task-export.js";
import { canEstimate, costFor, coveredTotal } from "./labor-cost.js";

const definitions = {
  general: ["Relatório geral", "Geral", "Acompanhar as operações e os indicadores do período."],
  tasks: ["Relatório de tarefas", "Tarefas", "Consultar a programação e a execução das tarefas."],
  task: ["Relatório individual de tarefa", "Tarefa", "Documentar os dados e o histórico da tarefa selecionada."],
  people: ["Relatório de funcionários", "Funcionarios", "Consultar a equipe e a distribuição do trabalho."],
  employee: ["Relatório individual de funcionário", "Funcionario", "Acompanhar as tarefas e os indicadores do funcionário selecionado."],
  performance: ["Relatório de produtividade", "Produtividade", "Comparar tarefas atribuídas e concluídas."],
  calendar: ["Relatório de cronograma", "Cronograma", "Acompanhar a programação e o andamento da agenda."],
  materials: ["Relatório de materiais", "Materiais", "Acompanhar quantidades, disponibilidade e movimentações registradas."],
  audit: ["Relatório de auditoria", "Auditoria", "Consultar os eventos de auditoria carregados na tela."],
  requests: ["Relatório de solicitações", "Solicitacoes", "Acompanhar pedidos e recebimentos de materiais."],
  costs: ["Relatório de custos operacionais", "Custos", "Estimar custos de mão de obra a partir das tarifas temporárias e dos tempos registrados."]
};

export const reportTitle = (kind) => definitions[kind][0];
export const requestReportStatuses = {
  pending: "Aguardando", partial: "Atendida parcialmente", delivery: "Confirmar recebimento", received: "Recebida"
};
const routes = {
  overview: ["general", "performance", "costs"],
  tasks: ["tasks", "task", "costs"],
  people: ["people", "employee", "performance"],
  calendar: ["calendar", "costs"],
  materials: ["materials"],
  audit: ["audit"],
  requests: ["requests"]
};
const taskKinds = new Set(["general", "tasks", "task", "people", "employee", "performance", "calendar", "costs"]);
export const taskBased = (kind) => taskKinds.has(kind);

export function reportKinds(model, state, fixed = "") {
  const identity = model.reportIdentity;
  if (!identity || identity.role !== state.role) return [];
  const kinds = (routes[state.route] || (fixed === "task" ? ["task"] : [])).filter((kind) => {
    if (kind === "costs") return canEstimate(model, state) && (state.route !== "calendar" || state.calendarMode === "tasks");
    if (["audit", "people", "employee"].includes(kind)) return identity.role === "manager";
    if (fixed === "task" || ["general", "tasks", "task", "performance"].includes(kind)) return model.canUse(state.role, "taskExport");
    if (kind === "calendar") return model.canUse(state.role, "calendar") &&
      (state.calendarMode !== "tasks" || model.canUse(state.role, "taskExport"));
    return model.canUse(state.role, kind);
  });
  if (!fixed) return kinds;
  if (fixed === "task" && model.canUse(state.role, "taskExport")) return ["task"];
  return kinds.includes(fixed) ? [fixed] : [];
}

const col = (key, title, width = 22, type) => ({ key, title, width, type });
const section = (name, columns, rows, options = {}) => ({ name, columns, rows, ...options });
const contains = (value, query) => value.toLocaleLowerCase("pt-BR").includes((query || "").toLocaleLowerCase("pt-BR"));
const inPeriod = (value, start, end) => (!start && !end) || Boolean(value && (!start || value >= start) && (!end || value <= end));
const monthLast = (iso) => new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), 0)).toISOString().slice(0, 10);
const fmtDay = (iso) => iso?.split("-").reverse().join("/") || "";

export function pagePeriod(model, state, fixed = "") {
  if (fixed) return {};
  if (state.route === "calendar") {
    if (state.calendarMode === "tasks") return { start: state.calendarAnchor, end: state.calendarAnchor };
    return { start: state.calendarMonth.slice(0, 7) + "-01", end: monthLast(state.calendarMonth) };
  }
  if (["tasks", "overview"].includes(state.route) && state.period !== "all") {
    if (state.period === "custom") return { start: state.dateStart || model.today, end: state.dateEnd || model.today };
    const period = model.range(state.period);
    return { ...period, end: state.period === "month" ? monthLast(period.start) : period.end };
  }
  return {};
}

export function reportScope(model, state, fixed = "", id = "") {
  const role = model.reportIdentity?.role;
  const people = role === "manager" ? model.employees(state.route === "people" ? state : {}) : [];
  let tasks = role && model.canUse(role, "taskExport") ? model.tasks({
    ...(state.route === "tasks" && !fixed ? state : {}), period: "all", role
  }) : [];
  if (state.route === "tasks" && !fixed && state.selected?.size) tasks = tasks.filter((task) => state.selected.has(task.id));
  if (state.route === "people" && !fixed) {
    const ids = new Set(people.map((person) => person.id));
    tasks = tasks.filter((task) => ids.has(task.employeeId));
  }
  if (fixed === "task") tasks = tasks.filter((task) => task.id === id);
  return { people, tasks, ...pagePeriod(model, state, fixed) };
}

export function pageFilters(model, state, fixed = "", labels = {}) {
  if (fixed) return [];
  const filters = {
    tasks: [["Busca", state.query], ["Situação", state.status === "blocked" ? "Aguardando material" : labels[state.status]?.label],
      ["Funcionário", model.employee(state.employee)?.name], ["Prioridade", ({ high: "Alta", normal: "Normal", low: "Baixa" })[state.priority]],
      ["Seleção", state.selected?.size ? "Somente tarefas marcadas no recorte atual" : ""]],
    people: [["Busca", state.query], ["Setor", state.peopleDepartment], ["Situação", ({ active: "Ativos", inactive: "Inativos" })[state.peopleStatus] || state.peopleStatus],
      ["Conexão", ({ online: "Conectados", offline: "Desconectados", linked: "Vinculados", unlinked: "Sem vínculo" })[state.peopleConnection] || state.peopleConnection]],
    materials: [["Busca", state.query], ["Origem", state.role === "employee" && state.materialTab !== "catalog" ? "Meus recebimentos" : "Estoque da empresa"]],
    audit: [["Usuário", state.auditActor], ["Área", state.auditArea], ["Operação", state.auditOperation],
      ["Entidade", state.auditEntity], ["Data", fmtDay(state.auditDate)], ["Busca", state.auditQuery]],
    calendar: [["Visualização", state.calendarMode === "tasks" ? "Tarefas do dia" : "Agenda geral do mês"]]
  };
  return (filters[state.route] || []).filter(([, value]) => value);
}

function tableMetrics(metrics) {
  return section("Resumo geral", [col("label", "Indicador", 42), col("value", "Valor", 24)],
    metrics.map(([label, value, type]) => ({ label, value, valueTypes: { value: type } })), { summary: true });
}

function performanceRows(tasks, model, state) {
  const groups = new Map();
  for (const task of tasks) {
    const employee = model.employee(task.employeeId);
    const byDepartment = state.analyticsGroup === "department" && state.role === "manager";
    const key = byDepartment ? employee?.department || "Sem setor" : task.employeeId || task.employeeName || "Sem atribuição";
    const group = groups.get(key) || { name: byDepartment ? key : employee?.name || task.employeeName || "Sem atribuição", total: 0, done: 0 };
    group.total++;
    if (task.status === "done") group.done++;
    groups.set(key, group);
  }
  return [...groups.values()].map((row) => ({ ...row, rate: row.done / row.total }));
}

function costSections(tasks, costs, model) {
  const sections = [];
  const fields = [col("planned", "Horas previstas", 18, "hours"), col("worked", "Horas registradas", 19, "hours"),
    col("estimated", "Custo previsto", 19, "money"), col("accumulated", "Custo acumulado", 19, "money"),
    col("realized", "Custo realizado", 19, "money"), col("difference", "Diferença realizada", 21, "money")];
  sections.push(section("Custos operacionais", [
    col("title", "Tarefa", 32), col("employee", "Funcionário", 26), col("rate", "Tarifa temporária (R$/h)", 22, "money"),
    ...fields, col("remaining", "Saldo em execução", 20, "money"), col("used", "Previsão utilizada", 20, "percent")
  ], costs.map((row, index) => ({ ...row, title: tasks[index].title,
    employee: model.employee(tasks[index].employeeId)?.name || tasks[index].employeeName }))));
  const groups = new Map();
  tasks.forEach((task, index) => {
    const key = task.employeeId || task.employeeName || "Sem atribuição";
    if (!groups.has(key)) groups.set(key, { name: model.employee(task.employeeId)?.name || task.employeeName || key, items: [] });
    groups.get(key).items.push(costs[index]);
  });
  if (tasks.length > 1) sections.push(section("Custos por funcionário", [col("name", "Funcionário", 28), col("tasks", "Tarefas", 13), ...fields],
    [...groups.values()].map(({ name, items }) => ({
      name, tasks: items.length,
      ...Object.fromEntries(fields.map(({ key, type }) => [key, coveredTotal(items, key, type === "money").value]))
    }))));
  return sections;
}

export function buildReport({ model, state, kind, fixed = "", id = "", filters = {}, labels = {}, now = new Date() }) {
  if (!reportKinds(model, state, fixed).includes(kind)) throw new Error("Seu perfil não tem acesso a este relatório.");
  const scope = reportScope(model, state, fixed, id);
  const start = filters.start || scope.start, end = filters.end || scope.end;
  if (start && end && start > end) throw new Error("A data inicial deve ser anterior ou igual à final.");
  const filterList = pageFilters(model, state, fixed, labels);
  const sections = [], notes = [], charts = [], metrics = [];
  const within = (value) => inPeriod(value, start, end);
  let subject = "";
  let count = 0;
  const add = (name, columns, rows, options) => {
    if (rows.length) sections.push(section(name, columns, rows, options));
  };

  if (taskBased(kind)) {
    const people = scope.people.filter((p) => !filters.employee || p.id === filters.employee);
    const selectedEmployee = kind === "employee" ? people.find((p) => p.id === (id || filters.employee)) : null;
    if (kind === "employee" && !selectedEmployee) throw new Error("Selecione o funcionário do relatório.");
    const tasks = scope.tasks.filter((t) => within(t.date) &&
      (!filters.employee || t.employeeId === filters.employee) &&
      (!selectedEmployee || t.employeeId === selectedEmployee.id) &&
      (!filters.task || t.id === filters.task) &&
      (!filters.status || t.status === filters.status) &&
      (kind !== "performance" || !state.analyticsDepartment || model.employee(t.employeeId)?.department === state.analyticsDepartment));
    if (kind === "calendar") tasks.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    if (filters.employee) filterList.push(["Funcionário selecionado", model.employee(filters.employee)?.name ||
      tasks[0]?.employeeName || filters.employee]);
    if (filters.task) filterList.push(["Tarefa selecionada", tasks[0]?.title || filters.task]);
    if (filters.status) filterList.push(["Situação selecionada", labels[filters.status]?.label || filters.status]);
    if (kind === "performance") {
      if (state.analyticsDepartment) filterList.push(["Setor dos indicadores", state.analyticsDepartment]);
      filterList.push(["Agrupamento", state.analyticsGroup === "department" ? "Setor" : "Funcionário"]);
    }
    notes.push("O recorte de tarefas usa a data de início prevista.");
    count = tasks.length;
    const base = taskReport(tasks, model, labels, now);
    const audits = state.role === "manager" && kind === "task" ? model.data.audit || [] : [];
    const costs = tasks.map((task) => costFor(model, task));
    const calendarAgenda = kind === "calendar" && state.calendarMode !== "tasks";
    if (kind === "task") {
      if (tasks.length !== 1) throw new Error("Selecione uma tarefa para o relatório individual.");
      subject = tasks[0].title;
    }
    if (selectedEmployee) {
      subject = selectedEmployee.name;
      add("Identificação", [col("name", "Funcionário", 30), col("job", "Cargo", 26), col("department", "Setor")], [selectedEmployee]);
      count++;
    }
    if (kind === "people") {
      count += people.length;
      add("Funcionários", [col("name", "Nome", 30), col("job", "Cargo"), col("department", "Setor"), col("active", "Situação")],
        people.map((p) => ({ ...p, active: p.active ? "Ativo" : "Inativo" })));
    }
    if (!calendarAgenda || tasks.length) {
      metrics.push(...base.metrics, ["Adiadas", tasks.filter((t) => t.status === "deferred").length],
        ["Funcionários atribuídos", new Set(tasks.map((t) => t.employeeId).filter(Boolean)).size]);
      for (const [label, key] of [["Horas previstas", "planned"], ["Horas registradas", "worked"]]) {
        const total = coveredTotal(costs, key);
        if (total.count) metrics.push([label + (total.count < tasks.length ? " (parcial)" : ""), total.value, "hours"]);
      }
      if (filters.charts !== false && ["general", "tasks", "employee", "performance"].includes(kind)) {
        charts.push(...base.charts.filter((chart) => chart.title === "Distribuição por situação" || chart.type === "line" ||
          kind === "tasks" && chart.title === "Tarefas por prioridade"));
      }
    }
    if ((filters.details !== false && kind !== "costs") || kind === "task") {
      const columns = kind === "calendar" ? base.columns.filter(({ key }) =>
        ["title", "employee", "date", "time", "endTime", "startedAt", "completedAt", "status"].includes(key)) :
        base.columns.filter(({ key }) => key !== "endDate");
      const taskId = tasks[0]?.idTarefa;
      const created = kind === "task" && taskId != null ? audits.find((record) => record.entity === "Tarefa" &&
        record.operation === "INSERT" && String(record.affectedId) === String(taskId)) : null;
      const attribution = created ? [col("createdAt", "Cadastro", 22, "datetime"), col("createdBy", "Responsável pelo cadastro", 28)] : [];
      add(kind === "calendar" ? "Programação de tarefas" : kind === "task" ? "Ficha da tarefa" : "Dados detalhados",
        [...columns, ...attribution, col("planned", "Horas previstas", 17, "hours"), col("worked", "Horas registradas", 18, "hours")],
        base.rows.map((row, i) => ({ ...row, planned: costs[i].planned, worked: costs[i].worked,
          createdAt: recordedDateTime(created?.at), createdBy: created?.actor?.name })), { profile: kind === "task" });
    }
    if (["task", "employee"].includes(kind) && filters.history !== false) {
      add("Histórico de tarefas", [col("title", "Tarefa", 27), col("at", "Data e hora", 23, "datetime"),
        col("text", "Registro", 54), col("origin", "Origem")], tasks.flatMap((t) => (t.history || []).map((h) =>
        ({ title: t.title, at: recordedDateTime(h.at), text: h.text, origin: h.origin }))));
    }
    if (["general", "people", "employee", "performance"].includes(kind)) {
      const rows = performanceRows(tasks, model, state);
      add("Desempenho", [col("name", "Funcionário ou setor", 31), col("total", "Atribuídas"),
        col("done", "Concluídas"), col("rate", "Taxa de conclusão", 22, "percent")], rows);
      if (filters.charts !== false && rows.length && kind !== "employee") {
        charts.push({ title: state.analyticsGroup === "department" ? "Conclusões por setor" : "Conclusões por funcionário",
          type: "bar", entries: rows.map((row) => [row.name, row.done]) });
      }
    }
    if (calendarAgenda) {
      const events = (model.data.events || []).filter((item) => within(item.date) && item.id !== undefined);
      const holidays = start && end
        ? Array.from({ length: Number(end.slice(0, 4)) - Number(start.slice(0, 4)) + 1 }, (_, i) => Number(start.slice(0, 4)) + i)
          .flatMap((year) => model.holidays(String(year))).filter((item) => within(item.date)) : [];
      const entries = [...events, ...holidays].sort((a, b) => a.date.localeCompare(b.date) || (a.time || "").localeCompare(b.time || ""));
      count += entries.length;
      add("Agenda", [col("date", "Data", 16, "date"), col("time", "Horário", 14, "time"),
        col("title", "Compromisso ou feriado", 35), col("description", "Descrição", 44)],
        entries.map((event) => ({ ...event, description: event.national ? "Feriado nacional" : event.description })));
    }
    if (kind === "calendar" && filters.charts !== false) {
      const timeline = tasks.filter((t, i) => costs[i].planned != null)
        .slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      if (timeline.length) charts.push({
        title: "Linha do tempo prevista", type: "timeline",
        entries: timeline.map((t) => [fmtDay(t.date) + " · " + t.title, t.time, t.endTime])
      });
    }
    if (canEstimate(model, state) && (kind === "costs" || filters.finance) && tasks.length) {
      for (const [label, key] of [["Previsto", "estimated"], ["Acumulado", "accumulated"], ["Realizado", "realized"], ["Diferença nas concluídas", "difference"]]) {
        const total = coveredTotal(costs, key, true);
        metrics.push([label + " (" + total.count + "/" + tasks.length + " tarefas)", total.value, "money"]);
      }
      sections.push(...costSections(tasks, costs, model));
      const compared = costs.filter((row) => row.estimated != null && row.realized != null);
      if (filters.charts !== false && compared.length) charts.push({ title: "Custos nas mesmas tarefas concluídas (R$)", type: "column",
        entries: [["Previsto", coveredTotal(compared, "estimated", true).value], ["Realizado", coveredTotal(compared, "realized", true).value]] });
      notes.push("Custos estimados de mão de obra com tarifas temporárias. Totais parciais incluem somente tarefas com os dados necessários.",
        "O custo acumulado usa a última consulta de execução. Horas registradas descontam as pausas recebidas do servidor.");
    }
    const comparableHours = costs.filter((row, index) => row.planned != null && row.worked != null && tasks[index].status === "done");
    if (filters.charts !== false && comparableHours.length && kind !== "task") charts.push({
      title: "Horas nas mesmas tarefas concluídas", type: "column",
      entries: [["Previstas", coveredTotal(comparableHours, "planned").value], ["Registradas", coveredTotal(comparableHours, "worked").value]]
    });
  }

  if (kind === "materials") {
    const own = state.role === "employee" && state.materialTab !== "catalog";
    if (!own) {
      const rows = model.data.materials.filter((m) => contains(m.name + " " + m.id, state.query)).map((m) => ({
        ...m, availability: m.stock == null || m.minimum == null ? "" : m.stock < m.minimum ? "Abaixo do mínimo" : "Adequado",
        statusStyle: m.stock < m.minimum ? { background: "FBE9E6", foreground: "873B34" } : null
      }));
      count += rows.length;
      metrics.push(["Materiais", rows.length], ["Abaixo do mínimo", rows.filter((m) => m.availability === "Abaixo do mínimo").length]);
      add("Estoque", [col("id", "Código", 14), col("name", "Material", 29), col("unit", "Unidade"),
        col("stock", "Disponível"), col("minimum", "Estoque mínimo"), col("availability", "Situação"), col("location", "Local")], rows);
      if (state.role === "manager" && filters.details !== false) {
        const ids = new Set(rows.map((m) => m.id));
        const needs = model.tasks({ role: state.role, period: "all" }).filter((t) => within(t.date)).flatMap((task) =>
          model.taskMaterials(task).filter((m) => ids.has(m.id)).map((m) => ({ ...m, task: task.title, date: task.date })));
        add("Necessidades por tarefa", [col("name", "Material", 27), col("task", "Tarefa", 34), col("date", "Programação", 19, "date"),
          col("quantity", "Quantidade prevista"), col("unit", "Unidade")], needs);
      }
    }
    if ((own || state.role === "manager") && filters.history !== false) {
      const rows = requestRows(model, state.role, within).filter((r) => Number(r.received) > 0 && contains(r.material + " " + r.materialId, state.query));
      count += rows.length;
      add("Recebimentos e consumo", requestColumns.filter(({ key }) => key !== "quantity"), rows);
      const moves = materialMovements(model, state, within);
      count += moves.length;
      add("Movimentações", [col("title", "Movimentação", 21), col("at", "Data e hora", 24, "datetime"),
        col("request", "Pedido", 18), col("name", "Material", 28), col("quantity", "Quantidade", 16),
        col("unit", "Unidade", 14), col("note", "Justificativa ou observação", 43)], moves);
      notes.push("Recebimentos e consumo refletem os registros disponíveis neste navegador.");
    }
    if (state.role === "manager" && filters.history !== false) {
      const byId = new Map(model.data.materials.filter((m) => contains(m.name + " " + m.id, state.query) && m.idMaterial != null)
        .map((m) => [String(m.idMaterial), m.name]));
      const changes = (model.data.audit || []).filter((record) => record.entity === "Material" &&
        byId.has(String(record.affectedId)) && within(recordedDateTime(record.at).slice(0, 10)));
      add("Histórico de estoque", [col("at", "Data e hora", 24, "datetime"), col("material", "Material", 25),
        col("actor", "Responsável", 25), col("action", "Ação", 40), col("note", "Detalhes", 42)], changes.map((record) => ({
        at: recordedDateTime(record.at), material: byId.get(String(record.affectedId)), actor: record.actor?.name,
        action: record.action, note: record.details
      })));
      if (changes.length) notes.push("O histórico de estoque usa os eventos de auditoria carregados nesta sessão.");
    }
  }

  if (kind === "requests") {
    const rows = requestRows(model, state.role, within, filters.status);
    if (filters.status) filterList.push(["Situação", requestReportStatuses[filters.status]]);
    count = rows.length;
    metrics.push(["Pedidos", new Set(rows.map((row) => row.id)).size]);
    add("Itens solicitados", requestColumns, rows);
    notes.push("As solicitações refletem os registros disponíveis neste navegador.");
  }

  if (kind === "audit") {
    const rows = model.auditRecords(state).map((row) => ({ at: recordedDateTime(row.at), name: row.actor.name,
      area: row.area, action: row.action, entity: row.entity, operation: row.operation })).filter((row) => within(row.at.slice(0, 10)));
    count = rows.length;
    metrics.push(["Eventos carregados", count]);
    add("Histórico de atividades", [col("at", "Data e hora", 22, "datetime"), col("name", "Usuário"),
      col("area", "Área"), col("action", "Ação", 38), col("entity", "Item", 24), col("operation", "Operação")], rows);
    notes.push("A exportação abrange os registros carregados na tela, até o limite da consulta inicial de 100 eventos.");
  }

  if (!count) throw new Error("Não há registros no recorte selecionado.");
  if (metrics.length) sections.unshift(tableMetrics(metrics));
  if (sections.some((block) => block.rows.some((row) => block.columns.some(({ key }) => row[key] == null || row[key] === "")))) {
    notes.push("Campos sem valor indicam dados indisponíveis ou que não se aplicam ao registro.");
  }
  const [title, file, purpose] = definitions[kind];
  const safe = (value) => value.normalize("NFD").replace(/\p{Mark}/gu, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 65);
  const generatedAt = workspaceClock.format(now);
  const period = start || end ? [start && "De " + fmtDay(start), end && "até " + fmtDay(end)].filter(Boolean).join(" ") : "Todo o período disponível";
  return { title, subject, purpose, period, filters: filterList.map(([name, value]) => name + " · " + value),
    company: model.reportIdentity.company, issuer: model.reportIdentity.name, generatedAt,
    filename: ["PlanIT", "Relatorio", file, safe(subject), generatedAt.slice(0, 10)].filter(Boolean).join("_"),
    sections, charts, notes };
}

const requestColumns = [col("id", "Pedido", 15), col("date", "Data do pedido", 19, "date"), col("task", "Tarefa", 26),
  col("employee", "Funcionário", 24), col("material", "Material", 23), col("quantity", "Solicitado", 15),
  col("received", "Recebido", 15), col("consumed", "Consumido", 15), col("balance", "Saldo recebido", 16),
  col("status", "Situação", 20), col("reason", "Justificativa", 30)];

function requestRows(model, role, within, status) {
  return model.requests(role).filter((r) => within(r.date) && (!status || model.requestStatus(r) === status))
    .flatMap((r) => (r.items || []).map((item) => ({
    id: r.id, date: r.date, task: model.task(r.taskId)?.title, employee: model.employee(r.employeeId)?.name,
    materialId: item.materialId, material: model.material(item.materialId)?.name || item.materialId,
    quantity: item.quantity, received: item.received, consumed: item.consumed,
    balance: item.received != null ? item.received - (item.consumed || 0) : null,
    status: requestReportStatuses[model.requestStatus(r)], reason: r.note || r.reason || r.justification
  })));
}

function materialMovements(model, state, within) {
  const rows = [];
  const add = (title, request, timestamp, item, note) => {
    const material = model.material(item.materialId);
    const name = material?.name || item.materialId;
    const at = recordedDateTime(timestamp);
    if (within(at.slice(0, 10)) && contains(name + " " + item.materialId, state.query)) {
      rows.push({ title, request: request.id, at, name, quantity: item.quantity, unit: material?.unit, note });
    }
  };
  for (const request of model.requests(state.role)) {
    for (const delivery of request.deliveries || []) {
      for (const item of delivery.items || []) {
        add("Entrega", request, delivery.date + "T" + delivery.time, item, delivery.note);
      }
    }
    for (const item of request.consumption || []) add("Consumo", request, item.at, item, item.note);
  }
  return rows.sort((a, b) => b.at.localeCompare(a.at));
}
