(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  Object.assign(window.PlanIT.DashboardView.prototype, {
    people(state) {
      const departments = [...new Set(this.model.data.employees.map((p) => p.department))].sort();
      const devicesReady = this.resourcesReady(["devices"]);
      const tasksReady = this.resourcesReady(["tasks"]);
      const people = this.model.employees(devicesReady ? state : { ...state, peopleConnection: "" });
      const relatedStatus = this.resourceFeedback(["tasks", "devices"], "retry-resources", "card");
      const openTasks = new Map();
      if (tasksReady) {
        for (const task of this.model.data.tasks) {
          if (task.status === "done" || task.status === "refused") continue;
          openTasks.set(task.employeeId, (openTasks.get(task.employeeId) || 0) + 1);
        }
      }
      return `<div class="toolbar"><span class="muted">${people.length} funcionários encontrados</span><select id="people-sort" class="period-select" aria-label="Ordenar funcionários"><option value="asc"${state.peopleSort === "asc" ? " selected" : ""}>Nome: A–Z</option><option value="desc"${state.peopleSort === "desc" ? " selected" : ""}>Nome: Z–A</option></select><div class="table-tools"><div class="search-field">${icon("search")}<input type="search" id="directory-search" aria-label="Buscar funcionário" placeholder="Nome, cargo ou setor…" value="${e(state.query)}"></div><button type="button" class="button" data-action="people-filters" aria-expanded="${Boolean(state.peopleFiltersOpen)}" aria-controls="people-filters">${icon("filter")}Filtrar</button></div></div>${state.peopleFiltersOpen ? `<section id="people-filters" class="inline-filters people-filters"><div><label for="people-department">Setor</label><select class="form-select" id="people-department"><option value="">Todos os setores</option>${departments.map((d) => `<option${state.peopleDepartment === d ? " selected" : ""}>${e(d)}</option>`).join("")}</select></div><div><label for="people-connection">Conexão</label><select id="people-connection" class="form-select"${devicesReady ? "" : " disabled"}><option value="">Todas</option><option value="online"${state.peopleConnection === "online" ? " selected" : ""}>Conectado</option><option value="offline"${state.peopleConnection === "offline" ? " selected" : ""}>Sem conexão / vínculo</option></select></div><div><label for="people-status">Cadastro</label><select id="people-status" class="form-select"><option value="">Todos</option><option value="active"${state.peopleStatus === "active" ? " selected" : ""}>Ativos</option><option value="inactive"${state.peopleStatus === "inactive" ? " selected" : ""}>Desativados</option></select></div>${button("Limpar", "clear-people-filters", "", "", "close")}</section>` : ""}${relatedStatus}<div class="employee-grid">${people
        .map((p) => {
          const device = devicesReady ? (this.model.data.devices.find((d) => (d.employeeId && (d.employeeId === p.id || d.employeeId === p.codigoMatricula)) || (d.idFuncionario && (d.idFuncionario === p.idFuncionario || d.idFuncionario === p.id))) || null) : null;
          const taskCount = openTasks.get(p.id) || 0;
          return `<article class="panel employee-card"><div class="person-heading">${avatar(p, "avatar-lg")}<div><h2>${e(p.name)}</h2><p>${e(p.job)}</p></div></div><div class="employee-meta"><span>${icon("people")}${e(p.department)}</span><span>${icon("requests")}${e(p.email)}</span><span>${icon("devices")}${e(devicesReady ? this.model.deviceName(device?.id) || "Sem dispositivo" : "Conexão indisponível")}${device ? badge(device.online ? "Conectado" : "Sem conexão", device.online ? "green" : "yellow") : ""}</span></div><div class="card-footer-actions"><span>${p.active ? (tasksReady ? `${taskCount} tarefas abertas` : "Tarefas indisponíveis") : badge("Desativado", "neutral")}</span>${button("Ver perfil", "employee-detail", p.id, "", "arrow")}</div></article>`;
        })
        .join(
          ""
        )}</div>${!people.length ? empty("Nenhum funcionário encontrado", "Ajuste os filtros ou tente outra busca.", "people") : ""}`;
    }
  });
})();
