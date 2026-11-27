import { buildReport, pageFilters, reportKinds, reportScope, reportTitle, requestReportStatuses, taskBased } from "../../utility/report-data.js";
import { canEstimate, captureExecution, clearTemporaryRates, costFor, coveredTotal, money, parseRate, saveTemporaryRates, taskCost } from "../../utility/labor-cost.js";

const { DashboardController, DashboardView, dashboardUI, taskStatuses } = window.PlanIT;
const { e, button } = dashboardUI;
const localeNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const rateNote = "Tarifa temporária desta aba, disponível até sair da conta ou fechar a aba.";
const checkbox = (name, label, checked = true) => '<label class="report-check"><input type="checkbox" name="' +
  name + '"' + (checked ? " checked" : "") + '> ' + label + '</label>';
const select = (name, label, values, placeholder) => '<label>' + label + '<select class="form-select" name="' + name + '">' +
  (placeholder ? '<option value="">' + placeholder + '</option>' : "") +
  values.map(([value, text]) => '<option value="' + e(value) + '">' + e(text) + '</option>').join("") + '</select></label>';
const dateField = (name, label, value) => '<label>' + label + '<input type="date" class="form-control" name="' +
  name + '" value="' + e(value || "") + '"></label>';

function rateField(rate) {
  return '<label for="report-hourly-rate">Valor da hora de trabalho (R$/h)</label>' +
    '<input id="report-hourly-rate" type="text" class="form-control" inputmode="decimal" maxlength="22" autocomplete="off" ' +
    'data-hourly-rate aria-describedby="report-rate-note" value="' + e(rate == null ? "" : money(rate / 100)) + '">' +
    '<small id="report-rate-note" class="form-helper">' + rateNote + '</small>';
}

function bindRate(input, update = () => {}) {
  const validate = () => {
    const value = parseRate(input.value);
    input.setCustomValidity(Number.isNaN(value) ? "Informe uma tarifa não negativa em reais, com até dois centavos." : "");
    update(value);
  };
  input.addEventListener("input", validate);
  input.addEventListener("blur", () => {
    const value = parseRate(input.value);
    if (value !== null && Number.isFinite(value)) input.value = money(value / 100);
  });
  validate();
}

let logoPromise;
function loadLogo() {
  if (logoPromise) return logoPromise;
  logoPromise = (async () => {
    const image = new Image();
    image.src = new URL("../../assets/images/planit-symbol.png", import.meta.url).href;
    await image.decode();
    const canvas = document.createElement("canvas");
    const scale = 192 / Math.max(image.naturalWidth, image.naturalHeight);
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", 0.92).split(",")[1];
    return { bytes: Uint8Array.from(atob(data), (character) => character.charCodeAt(0)), width: canvas.width, height: canvas.height };
  })().catch((error) => {
    logoPromise = undefined;
    throw error;
  });
  return logoPromise;
}

function exportFile(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

DashboardController.prototype.openReport = function (fixed = "", id = "") {
  const kinds = reportKinds(this.model, this.state, fixed);
  if (!kinds.length) return this.view.toast("Seu perfil não tem acesso a este relatório.", true);
  const scope = reportScope(this.model, this.state, fixed, id);
  const filters = pageFilters(this.model, this.state, fixed, taskStatuses);
  const taskOptions = scope.tasks.filter((task) => (!scope.start || task.date >= scope.start) && (!scope.end || task.date <= scope.end));
  const subjects = [...new Map(scope.tasks.map((task) => [task.employeeId, this.model.employee(task.employeeId)?.name || task.employeeName]))
    .entries()].filter(([key, name]) => key && name);
  const people = this.state.route === "people" ? scope.people.map((person) => [person.id, person.name]) : subjects;
  const summary = filters.map(([label, value]) => e(label + " · " + value)).join(" | ");
  const statuses = kinds.includes("requests") ? Object.entries(requestReportStatuses) :
    scope.tasks.length && !fixed && kinds.some(taskBased) ? Object.entries(taskStatuses).map(([value, item]) => [value, item.label]) : [];
  this.view.dialog("Gerar relatório", '<form class="report-form"><p class="dialog-description">' +
    (summary ? "Filtros da página · " + summary : "O relatório usa os registros disponíveis nesta área.") + '</p>' +
    '<div class="dialog-fields">' + select("kind", "Modelo", kinds.map((kind) => [kind, reportTitle(kind)])) +
    select("format", "Formato", [["pdf", "PDF (.pdf)"], ["xlsx", "Excel (.xlsx)"]]) +
    '<div class="report-dates full-width">' + dateField("start", "Data inicial", scope.start) +
    dateField("end", "Data final", scope.end) + '</div>' +
    (this.state.role === "manager" && kinds.some(taskBased) && !fixed && people.length ?
      select("employee", "Funcionário", people, "Todos no recorte") : "") +
    (!fixed && kinds.some(taskBased) && scope.tasks.length ? select("task", "Tarefa", scope.tasks.map((task) => [task.id, task.title]), "Todas no recorte") : "") +
    (statuses.length ? select("status", "Situação", statuses, "Todas no recorte") : "") +
    '</div><details class="report-options"><summary>Informações do relatório</summary><div class="report-checks">' +
    checkbox("details", "Dados detalhados") + checkbox("charts", "Gráficos") + checkbox("history", "Histórico e movimentações") +
    (canEstimate(this.model, this.state) && kinds.some(taskBased) ? checkbox("finance", "Estimativas de mão de obra", this.model.reportRates.size > 0) : "") +
    '</div></details><p class="report-feedback muted" role="status" aria-live="polite"></p><div class="dialog-actions">' +
    button("Cancelar", "close-dialog") + '<button type="submit" class="button button-dark">Gerar relatório</button></div></form>', true);
  const form = this.view.dialogElement.querySelector(".report-form");
  const fields = form.elements;
  const submit = form.querySelector('button[type="submit"]');
  const feedback = form.querySelector(".report-feedback");
  const updateFields = () => {
    const kind = fields.kind.value;
    for (const name of ["employee", "task", "status", "details", "charts", "history", "finance"]) {
      const field = fields[name];
      if (!field) continue;
      const enabled = {
        employee: taskBased(kind), task: taskBased(kind), status: taskBased(kind) || kind === "requests",
        details: (taskBased(kind) && kind !== "task" && kind !== "costs") || kind === "materials",
        charts: taskBased(kind) && kind !== "task", history: ["task", "employee", "materials"].includes(kind),
        finance: taskBased(kind) && kind !== "costs"
      }[name];
      field.disabled = !enabled;
      field.closest("label").hidden = !enabled;
    }
    if (fields.employee) fields.employee.required = kind === "employee";
    if (fields.task) fields.task.required = kind === "task";
    form.querySelector(".report-options").hidden = !form.querySelector(".report-checks label:not([hidden])");
  };
  fields.kind.addEventListener("change", updateFields);
  for (const name of ["start", "end", "employee", "status"]) {
    fields[name]?.addEventListener("change", refreshTasks);
  }
  function refreshTasks() {
    if (!fields.task) return;
    const chosen = fields.task.value;
    const active = [fields.start.value, fields.end.value].some(Boolean) ? scope.tasks : taskOptions;
    const available = active.filter((task) => (!fields.start.value || task.date >= fields.start.value) &&
      (!fields.end.value || task.date <= fields.end.value) && (!fields.employee?.value || task.employeeId === fields.employee.value) &&
      (!fields.status?.value || task.status === fields.status.value));
    fields.task.replaceChildren(new Option("Todas no recorte", ""),
      ...available.map((task) => new Option(task.title, task.id, false, task.id === chosen)));
  }
  updateFields();
  refreshTasks();
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (this.exportInProgress) return;
    const format = fields.format.value;
    const options = Object.fromEntries(new FormData(form));
    for (const name of ["details", "charts", "history", "finance"]) options[name] = Boolean(fields[name]?.checked && !fields[name].disabled);
    this.exportInProgress = true;
    submit.disabled = true;
    submit.textContent = "Gerando…";
    feedback.textContent = "Preparando o arquivo.";
    form.setAttribute("aria-busy", "true");
    try {
      const resources = taskBased(options.kind) && !["costs", "calendar"].includes(options.kind) ? ["materials"] : [];
      if (this.state.role === "manager" && (options.kind === "task" || options.kind === "materials" && options.history))
        resources.push("audit");
      if (resources.length && !await this.requireResources(resources))
        throw new Error("Tente novamente quando as informações estiverem disponíveis.");
      if (!form.isConnected || !this.view.dialogElement.open) return;
      const report = buildReport({ model: this.model, state: this.state, labels: taskStatuses, kind: options.kind, fixed, id, filters: options });
      const logo = await loadLogo();
      if (!form.isConnected || !this.view.dialogElement.open) return;
      if (format === "pdf") {
        const { reportPdf } = await import("../../utility/report-pdf.js");
        if (!form.isConnected || !this.view.dialogElement.open) return;
        exportFile(report.filename + ".pdf", reportPdf(report, logo), "application/pdf");
      } else {
        const { reportWorkbook } = await import("../../utility/task-xlsx.js");
        if (!form.isConnected || !this.view.dialogElement.open) return;
        exportFile(report.filename + ".xlsx", reportWorkbook(report, logo), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      }
      feedback.textContent = "Relatório gerado. Download iniciado.";
      this.view.toast(feedback.textContent);
      if (options.kind === "audit") {
        const events = report.sections.find(({ name }) => name === "Histórico de atividades").rows.length;
        this.model.addAudit("Auditoria", "Histórico exportado", events + " eventos de auditoria");
        this.model.save();
      }
    } catch (error) {
      feedback.textContent = error.message ? "Não foi possível gerar o relatório. " + error.message : "Não foi possível gerar o relatório.";
    } finally {
      this.exportInProgress = false;
      submit.disabled = false;
      submit.textContent = "Gerar relatório";
      form.removeAttribute("aria-busy");
    }
  });
};

DashboardController.prototype.bindLaborEstimate = function () {
  if (!canEstimate(this.model, this.state)) return;
  const body = this.view.dialogElement;
  const form = body.querySelector('form[data-form="task"], form[data-form="reschedule"], form[data-form="employee"]');
  if (!form) return;
  const id = form.dataset.id;
  const task = id ? this.model.task(id) : null;
  const newEmployee = form.dataset.form === "employee";
  const box = document.createElement("fieldset");
  box.className = "form-section report-labor";
  const worker = form.elements.employeeId;
  const employeeId = () => worker?.value || task?.employeeId;
  box.innerHTML = '<legend>Estimativa de mão de obra</legend>' +
    rateField(this.model.reportRates.get(employeeId())) + (newEmployee ? "" : '<p data-cost-preview class="muted" role="status"></p>');
  form.querySelector(".dialog-actions")?.before(box);
  const input = box.querySelector("input");
  const update = (rate) => {
    if (newEmployee) return;
    const preview = box.querySelector("[data-cost-preview]");
    if (!employeeId()) {
      preview.textContent = "Selecione o funcionário responsável.";
      return;
    }
    const cost = taskCost({ time: form.elements.time?.value, endTime: form.elements.endTime?.value }, rate);
    preview.textContent = cost.estimated == null ? "Informe os horários previstos e uma tarifa válida." :
      "Custo previsto " + money(cost.estimated) + " · " + localeNumber.format(cost.planned) + " h";
  };
  bindRate(input, update);
  worker?.addEventListener("change", () => {
    const value = this.model.reportRates.get(employeeId());
    input.value = value == null ? "" : money(value / 100);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  for (const name of ["time", "endTime"]) {
    form.elements[name]?.addEventListener("input", () => update(parseRate(input.value)));
    form.elements[name]?.addEventListener("change", () => update(parseRate(input.value)));
  }
};

DashboardController.prototype.setTemporaryRate = function (id, value) {
  if (!id || value === undefined || Number.isNaN(value) || !canEstimate(this.model, this.state)) return;
  if (value == null) this.model.reportRates.delete(id);
  else this.model.reportRates.set(id, value);
  saveTemporaryRates(this.model);
};

DashboardController.prototype.bindEmployeeRate = function (id) {
  if (!canEstimate(this.model, this.state)) return;
  const body = this.view.dialogElement.querySelector("#workspace-dialog-body");
  const section = document.createElement("form");
  section.className = "form-section report-labor";
  const tasks = this.model.tasks({ role: "manager", period: "all" }).filter((task) => task.employeeId === id);
  section.innerHTML = '<h3>Estimativa de mão de obra</h3>' + rateField(this.model.reportRates.get(id)) +
    '<div class="dialog-actions"><button type="submit" class="button">Aplicar tarifa temporária</button></div>' +
    costSummary(this.model, tasks);
  body.append(section);
  const input = section.querySelector("input");
  bindRate(input);
  section.addEventListener("submit", (event) => {
    event.preventDefault();
    this.setTemporaryRate(id, parseRate(input.value));
    section.querySelector(".report-costs").outerHTML = costSummary(this.model, tasks);
    this.render();
    this.view.toast("Tarifa temporária atualizada.");
  });
};

DashboardController.prototype.refreshReportExecution = async function (target) {
  if (!canEstimate(this.model, this.state) || this.refreshingReportExecution) return;
  this.refreshingReportExecution = true;
  target.disabled = true;
  target.setAttribute("aria-busy", "true");
  try {
    const { tasks } = reportScope(this.model, this.state, target.dataset.id ? "task" : "", target.dataset.id);
    const known = new Map(tasks.map((task) => [task.id, {
      task, status: task.status, start: task.startedAt, end: task.completedAt, employee: task.employeeId
    }]));
    if (!known.size) return this.view.toast("Não há tarefas para atualizar.", true);
    const response = await window.PlanIT.API.get("/tarefas");
    if (!Array.isArray(response)) throw new Error("A consulta não retornou os tempos das tarefas.");
    for (const data of response) {
      const id = data.id || "TAR-" + String(data.idTarefa).padStart(3, "0");
      const prior = known.get(id);
      if (!prior || this.model.task(id) !== prior.task) continue;
      const { task, status, start, end, employee } = prior;
      if (task.status !== status || task.startedAt !== start || task.completedAt !== end ||
          task.employeeId !== employee || data.employeeId !== employee) continue;
      const snapshot = captureExecution(data);
      this.model.reportExecution.set(id, snapshot);
      if (!snapshot) continue;
      Object.assign(task, {
        status: snapshot.status, startedAt: snapshot.startedAt, completedAt: snapshot.completedAt || null,
        elapsedMs: data.elapsedMs, pausedMs: data.pausedMs
      });
    }
    this.render();
    if (target.isConnected && target.dataset.id && this.view.dialogElement.open) this.openTask(target.dataset.id);
    this.view.toast("Tempos de execução atualizados.");
  } catch (error) {
    this.view.toast(error.message || "Não foi possível consultar os tempos de execução.", true);
  } finally {
    this.refreshingReportExecution = false;
    target.disabled = false;
    target.removeAttribute("aria-busy");
  }
};

function costSummary(model, tasks) {
  const costs = tasks.map((task) => costFor(model, task));
  const moneyStat = (label, key) => {
    const total = coveredTotal(costs, key, true);
    return [label, money(total.value), total.count];
  };
  const hours = coveredTotal(costs, "worked");
  const values = [moneyStat("Custo previsto", "estimated"), moneyStat("Custo acumulado", "accumulated"),
    moneyStat("Custo realizado", "realized"), moneyStat("Diferença realizada", "difference"),
    moneyStat("Saldo da previsão em execução", "remaining"),
    ["Horas registradas", hours.value == null ? "Não informado" : localeNumber.format(hours.value) + " h", hours.count]];
  if (costs.length === 1 && costs[0].used != null) values.push(["Previsão utilizada", localeNumber.format(costs[0].used * 100) + "%", 1]);
  return '<dl class="report-costs">' + values.map(([label, value, count]) =>
    '<div><dt>' + label + '</dt><dd>' + e(value) + (count > 0 && count < tasks.length ?
      '<small>' + count + ' de ' + tasks.length + ' tarefas</small>' : '') + '</dd></div>').join("") + '</dl>';
}

function costComparison(model, tasks) {
  const comparable = tasks.map((task) => costFor(model, task))
    .filter((row) => row.estimated != null && row.realized != null);
  const planned = coveredTotal(comparable, "estimated", true).value;
  const realized = coveredTotal(comparable, "realized", true).value;
  const max = Math.max(planned, realized);
  if (!max) return "";
  const bar = (label, value) => '<div><span>' + label + '</span><meter min="0" max="' + max + '" value="' +
    value + '" aria-label="' + label + '"></meter><strong>' + e(money(value)) + '</strong></div>';
  return '<div class="report-cost-comparison"><h3>Comparação nas tarefas concluídas com dados de custo</h3>' +
    bar("Previsto", planned) + bar("Realizado", realized) + '</div>';
}

DashboardView.prototype.reportCostPanel = function (state) {
  if (!canEstimate(this.model, state) || !["overview", "tasks", "calendar"].includes(state.route)) return "";
  if (!this.model.reportRates.size || state.route === "calendar" && state.calendarMode !== "tasks") return "";
  const scope = reportScope(this.model, state);
  const tasks = scope.tasks.filter((task) => (!scope.start || task.date >= scope.start) && (!scope.end || task.date <= scope.end));
  if (!tasks.length) return "";
  return '<section class="panel report-cost-panel"><div class="report-panel-heading"><h2>Estimativas de mão de obra</h2>' +
    button("Atualizar tempos", "refresh-report-execution") + '</div>' + costSummary(this.model, tasks) +
    (state.route === "overview" || state.route === "calendar" ? costComparison(this.model, tasks) : "") +
    '<p class="muted">Tarifas temporárias. Tempos de execução da última consulta, descontadas as pausas registradas.</p></section>';
};

DashboardView.prototype.reportAction = function (state) {
  return !["tasks", "audit"].includes(state.route) && reportKinds(this.model, state).length ?
    button("Gerar relatório", "open-report", "", "", "download") : "";
};

window.PlanIT.reportUI = {
  clearTemporaryRates,
  readRate(form) {
    const input = form.querySelector("[data-hourly-rate]");
    return input ? parseRate(input.value) : undefined;
  },
  taskButton: (model, state, id) => reportKinds(model, state, "task").length ?
    button("Gerar relatório", "report-task", id, "", "download") : "",
  employeeButton: (model, state, id) => reportKinds(model, state, "employee").length ?
    button("Gerar relatório", "report-employee", id, "", "download") : "",
  taskCosts: (model, state, task) => canEstimate(model, state) ?
    '<section class="report-cost-panel"><div class="report-panel-heading"><h3>Estimativa de mão de obra</h3>' +
    button("Atualizar tempos", "refresh-report-execution", task.id) + '</div>' + costSummary(model, [task]) +
    '<p class="muted">Valores calculados com a tarifa temporária do funcionário e o tempo da última consulta.</p></section>' : ""
};
