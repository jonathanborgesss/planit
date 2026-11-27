(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  Object.assign(window.PlanIT.DashboardView.prototype, {
    taskTable(state, compact = false) {
      const tasks = this.model.tasks(state);
      const size = compact ? 5 : 8;
      const pages = Math.max(1, Math.ceil(tasks.length / size));
      const page = compact ? 1 : Math.min(state.page, pages);
      const records = tasks.slice((page - 1) * size, page * size);
      const selected = state.selected || new Set();
      const canExport = this.model.canUse(state.role, "taskExport");
      return `<section class="panel table-panel" aria-label="Lista de tarefas"><div class="panel-title"><div><h2>${compact ? "Tarefas recentes" : "Todas as atividades"}</h2><p>${tasks.length} ${tasks.length === 1 ? "tarefa" : "tarefas"} ${state.period === "all" ? (tasks.length === 1 ? "cadastrada" : "cadastradas") : "no período"}</p></div><div class="table-tools"><div class="search-field">${icon("search")}<input type="search" id="task-search" placeholder="Buscar tarefa…" aria-label="Buscar tarefa" value="${e(state.query)}"></div><button type="button" class="button" data-action="filter" aria-expanded="${Boolean(state.filtersOpen)}" aria-controls="task-filters">${icon("filter")}Filtrar${state.status || state.employee || state.priority ? '<span class="filter-active-dot"></span>' : ""}</button>${!compact && canExport ? button("Gerar relatório", "export-tasks", "", "", "download") : ""}</div></div>
        ${state.filtersOpen ? `<section class="inline-filters" id="task-filters" aria-label="Filtrar tarefas"><h3>${icon("filter")}Filtrar tarefas</h3>${new window.PlanIT.DashboardDialogs(this.model).filter(state)}</section>` : ""}
        ${selected.size ? `<div class="bulk-actions">${selected.size} ${selected.size === 1 ? "tarefa selecionada" : "tarefas selecionadas"}${canExport ? button("Gerar relatório", "export-tasks", "", "button-soft", "download") : ""}${button("Limpar", "clear-selection")}</div>` : ""}
        <div class="table-scroll"><table class="workspace-table"><thead><tr>${canExport ? `<th scope="col"><input type="checkbox" class="table-checkbox" data-action="select-all" aria-label="Selecionar tarefas desta página"${records.length && records.every((t) => selected.has(t.id)) ? " checked" : ""}></th>` : ""}<th scope="col">Tarefa</th><th scope="col">Funcionário</th><th scope="col">Programação</th><th scope="col">Situação</th>${!compact ? '<th scope="col">Prioridade</th>' : ""}<th scope="col"><span class="visually-hidden">Ações</span></th></tr></thead><tbody>${records.map((t) => `<tr>${canExport ? `<td><input type="checkbox" class="table-checkbox" data-action="select-task" data-id="${e(t.id)}" aria-label="Selecionar ${e(t.title)}"${selected.has(t.id) ? " checked" : ""}></td>` : ""}<td><button type="button" class="task-name" data-action="task-detail" data-id="${e(t.id)}">${e(t.title)}</button><span class="task-subline">${e(t.id)} · ${e(t.location || "Local não informado")}${this.model.blocked(t.id) ? " · Material pendente" : ""}</span></td><td><span class="person-cell">${avatar(this.model.employee(t.employeeId))}${e(this.model.employee(t.employeeId)?.name || "Não atribuído")}</span></td><td>${e(date(t.date))}<span class="task-subline">${e(t.time)}${t.endTime ? "–" + e(t.endTime) : ""}</span></td><td>${statusBadge(t.status)}</td>${!compact ? `<td>${priority(t.priority)}</td>` : ""}<td><button type="button" class="icon-button" data-action="task-detail" data-id="${e(t.id)}" aria-label="Ver detalhes de ${e(t.title)}">${icon("more")}</button></td></tr>`).join("") || `<tr><td colspan="${(compact ? 5 : 6) + Number(canExport)}">${empty("Nenhuma tarefa encontrada", "Tente outro período ou ajuste os filtros.")}</td></tr>`}</tbody></table></div><div class="table-footer"><span>${records.length ? `${(page - 1) * size + 1}–${Math.min(page * size, tasks.length)} de ${tasks.length} ${tasks.length === 1 ? "tarefa" : "tarefas"}` : "Nenhum resultado"}</span>${compact ? '<button type="button" class="text-action" data-action="go-tasks">Ver todas →</button>' : `<div class="table-pagination"><button type="button" class="icon-button" data-action="page-prev" aria-label="Página anterior"${page <= 1 ? " disabled" : ""}>${icon("back")}</button><span class="page-number">${page}</span><span>de ${pages}</span><button type="button" class="icon-button" data-action="page-next" aria-label="Próxima página"${page >= pages ? " disabled" : ""}>${icon("arrow")}</button></div>`}</div></section>`;
    },
    tasks(state) {
      const tabs = [
        ["", "Todas", "tasks"],
        ["doing", "Em andamento", "play"],
        ["pending", "Pendentes", "clock"],
        ["done", "Concluídas", "check"],
        ["blocked", "Falta material", "materials"]
      ];
      return `<div class="toolbar"><div class="tab-list" role="group" aria-label="Filtrar situação">${tabs.map(([id, text, name]) => `<button type="button" data-action="task-tab" data-id="${id}" class="status-tab status-${id || "all"} ${state.status === id ? "active" : ""}" aria-pressed="${state.status === id}">${id ? icon(name) : ""}${text}</button>`).join("")}</div><select id="task-sort" class="period-select" aria-label="Ordenar tarefas"><option value="newest"${state.sort === "newest" ? " selected" : ""}>Mais recentes</option><option value="oldest"${state.sort === "oldest" ? " selected" : ""}>Mais antigas</option></select></div>${state.period === "custom" ? `<div class="date-range-filter" aria-label="Período das tarefas"><div><label for="task-date-start">De</label><input id="task-date-start" type="date" class="period-select" value="${e(state.dateStart)}" max="${e(state.dateEnd)}"></div><div><label for="task-date-end">Até</label><input id="task-date-end" type="date" class="period-select" value="${e(state.dateEnd)}" min="${e(state.dateStart)}"></div><span class="muted">Pela data de início prevista</span></div>` : ""}${this.taskTable(state)}`;
    }
  });
})();
