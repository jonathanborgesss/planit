(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, button, empty, chartFill } =
    window.PlanIT.dashboardUI;
  Object.assign(window.PlanIT.DashboardView.prototype, {
    overview(state) {
      const manager = state.role === "manager";
      const canSeeTasks = this.model.canUse(state.role, "tasks");
      const canSeeRequests = this.model.canUse(state.role, "requests");
      const shortcuts = (manager ? ["people", "materials", "requests", "devices"] : ["tasks", "calendar", "materials", "action:view-schedule", "requests"])
        .filter((route) => route.startsWith("action:") || this.model.canUse(state.role, route));
      if (!canSeeTasks && !shortcuts.length)
        return empty("Nenhuma área disponível", "O gestor pode liberar áreas para este perfil.", "shield");

      const taskSummary = canSeeTasks ? this.resourceSection(["tasks"], () => this.overviewSummary(state), "cards") : "";
      const quickAccess = shortcuts.length ? `<section class="shortcut-section" aria-labelledby="shortcut-title"><h2 id="shortcut-title">Acessos rápidos</h2><div class="shortcut-grid">${shortcuts.map((route) => this.overviewShortcut(route, state)).join("")}</div></section>` : "";
      let details = '<section id="overview-details" hidden></section>';
      if (state.overviewExpanded || !canSeeTasks && canSeeRequests) {
        const charts = canSeeTasks ? this.resourceSection(["tasks", "employees"], () => this.overviewCharts(state), "cards") : "";
        const requests = canSeeRequests ? this.resourceSection(["employees", "materials"], () => this.overviewRequests(state)) : "";
        details = `<section id="overview-details" class="overview-details"><div class="analytics-content">${charts}${requests}</div></section>`;
      }
      return taskSummary + quickAccess + details;
    },
    overviewSummary(state) {
      const stats = this.model.statistics(state);
      const active = state.role === "employee" && this.model.tasks({ role: state.role, period: "today" }).find((task) => task.status === "doing");
      const metrics = [
        ["doing", "Em andamento", stats.doing, "play"],
        ["pending", "Pendentes", stats.pending, "clock"],
        ["done", "Concluídas", stats.done, "check"],
        ["blocked", "Falta material", stats.blocked, "materials"]
      ];
      return `<div class="overview-essential"><section class="panel summary-card"><div class="section-eyebrow">${icon("calendar")}Resumo ${state.period === "today" ? "de hoje" : "do período"}</div><div class="summary-count">${stats.total}<small>${stats.total === 1 ? "tarefa" : "tarefas"}</small></div><p class="summary-subtitle">${stats.done} concluídas · ${stats.completion}% finalizado</p><div class="progress-line" role="progressbar" aria-label="Tarefas concluídas" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${stats.completion}">${chartFill(stats.completion)}</div><div class="summary-actions"><button type="button" id="overview-details-toggle" class="button button-dark" data-action="overview-details" aria-expanded="${Boolean(state.overviewExpanded)}" aria-controls="overview-details">${icon("overview")}${state.overviewExpanded ? "Ocultar detalhes" : "Ver mais detalhes"}${icon("chevron")}</button></div></section><section class="overview-metrics" aria-label="Situação das tarefas no período">${metrics.map(([key, label, value, name]) => `<button type="button" class="metric-card metric-${key} ${key === "doing" ? "accent" : ""}" data-action="metric" data-id="${key}"><span class="metric-symbol">${icon(name)}</span><span class="metric-description"><span class="metric-label">${label}</span><strong class="metric-value">${value}</strong></span>${icon("arrow")}</button>`).join("")}</section></div>${active ? `<button class="running-task-banner" type="button" data-action="task-detail" data-id="${e(active.id)}"><span class="running-indicator">${icon("play")}</span><span><small>Em execução</small><strong>${e(active.title)}</strong></span><span class="timer-inline" data-task-timer="${e(active.id)}">00:00:00</span>${icon("arrow")}</button>` : ""}`;
    },
    overviewShortcut(route, state) {
      if (route === "action:view-schedule") {
        return `<button type="button" class="shortcut-card" data-action="view-schedule"><span class="shortcut-symbol">${icon("calendar")}</span><strong>Ver Escala</strong><small>Horário, pausas e férias</small>${icon("arrow")}</button>`;
      }
      const manager = state.role === "manager";
      const labels = { people: "Equipe", materials: manager ? "Estoque" : "Meus materiais", requests: manager ? "Solicitações" : "Meus pedidos", devices: "Dispositivos", tasks: "Minhas tarefas", calendar: "Cronograma" };
      const names = { people: ["employees"], materials: manager ? ["materials"] : [], requests: [], devices: ["devices"], tasks: ["tasks"], calendar: [] };
      return this.resourceSection(names[route], () => {
        const captions = {
          people: () => this.model.data.employees.filter((p) => p.active).length + " funcionários",
          materials: () => manager ? this.model.data.materials.filter((m) => m.stock < m.minimum).length + " com saldo baixo" : "Recebimentos por tarefa",
          requests: () => {
            const count = this.model.requests(state.role).filter((request) => this.model.requestStatus(request) !== "received").length;
            return count + (count === 1 ? " pedido pendente" : " pedidos pendentes");
          },
          devices: () => this.model.data.devices.filter((d) => d.online).length + " conectados",
          tasks: () => this.model.statistics(state).total + " para hoje",
          calendar: () => "Agenda da empresa"
        };
        return `<button type="button" class="shortcut-card" data-route="${route}"><span class="shortcut-symbol">${icon(route)}</span><strong>${labels[route]}</strong><small>${e(captions[route]())}</small>${icon("arrow")}</button>`;
      }, "card");
    },
    overviewCharts(state) {
      const series = Array.from({ length: 7 }, () => ({ done: 0, open: 0 }));
      for (const task of this.model.tasks({ role: state.role, period: "week" })) {
        const day = series[(new Date(`${task.date}T12:00:00`).getDay() + 6) % 7];
        if (!day) continue;
        if (task.status === "done") day.done++;
        else if (task.status !== "refused") day.open++;
      }
      const max = Math.max(4, ...series.map((x) => x.done + x.open));
      const weekly = `<section class="panel chart-panel"><div class="panel-title"><div><h2>Atividade na semana</h2><p>Concluídas e em aberto por dia</p></div>${icon("calendar")}</div><div class="chart-legend"><span><i class="legend-dot"></i>Concluídas</span><span><i class="legend-dot orange"></i>Em aberto</span></div><div class="bar-chart" role="img" aria-label="${e(series.map((x, i) => `${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][i]}: ${x.done} concluídas, ${x.open} em aberto`).join("; "))}"><div class="chart-axis"><span>${max}</span><span>${Math.round(max / 2)}</span><span>0</span></div><div class="chart-plot">${series.map((x, i) => `<div class="chart-column"><div class="bar-stack"><svg class="completed" height="${(x.done / max) * 128}" aria-hidden="true"><rect width="100%" height="100%" /></svg><svg class="running" height="${(x.open / max) * 128}" aria-hidden="true"><rect width="100%" height="100%" /></svg></div><span class="chart-day">${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][i]}</span></div>`).join("")}</div></div></section>`;
      return window.PlanIT.renderAnalytics(this.model, state, weekly);
    },
    overviewRequests(state) {
      const requests = this.model.requests(state.role).filter((request) => this.model.requestStatus(request) !== "received");
      return `<div class="overview-expanded"><section class="panel pending-requests-panel"><div class="panel-title"><h2>Pedidos pendentes</h2>${icon("materials")}</div>${
        requests
          .slice(0, 3)
          .map(
            (r) =>
              `<button type="button" class="request-preview" data-action="request-detail" data-id="${e(r.id)}"><span class="request-icon">${icon("materials")}</span><span><strong>${e(this.model.material(r.items[0]?.materialId)?.name)}</strong><small>${e(r.id)} · ${e(this.model.employee(r.employeeId)?.name)}</small></span>${icon("arrow")}</button>`
          )
          .join("") || '<p class="muted">Nenhum pedido pendente.</p>'
      }${button("Ver solicitações", "go-requests", "", "", "arrow")}</section></div>`;
    }
  });
})();
