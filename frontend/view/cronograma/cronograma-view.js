(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  Object.assign(window.PlanIT.DashboardView.prototype, {
    calendar(state) {
      const canSeeTasks = this.model.canUse(state.role, "tasks");
      const general = state.calendarMode !== "tasks" || !canSeeTasks;
      const selected = state.calendarAnchor;
      const tasks = this.model.tasks({ role: state.role, period: "all" });
      const allDates = this.model.monthDays(state.calendarMonth);
      const last = allDates.findLastIndex((day) => day.startsWith(state.calendarMonth.slice(0, 7)));
      const dates = allDates.slice(0, Math.ceil((last + 1) / 7) * 7);
      const events = [
        ...this.model.data.events,
        ...[...new Set(dates.map((d) => d.slice(0, 4)))].flatMap((year) => this.model.holidays(year))
      ];
      const dayEvents = events
        .filter((item) => item.date === selected)
        .sort((a, b) => (a.time || "").localeCompare(b.time || ""));
      const dayTasks = tasks.filter((task) => task.date === selected).sort((a, b) => a.time.localeCompare(b.time));
      const monthLabel = displayDate(
        new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(
          new Date(state.calendarMonth.slice(0, 7) + "-01T12:00:00")
        )
      );
      const entry = (item) =>
        item.national
          ? `<div class="agenda-entry holiday">${icon("sun")}<div><strong>${e(item.title)}</strong><small>Feriado nacional · dia inteiro</small></div></div>`
          : `<button class="agenda-entry" type="button" data-action="event-detail" data-id="${e(item.id)}">${icon(item.type === "holiday" ? "sun" : "calendar")}<span><strong>${e(item.title)}</strong><small>${item.time ? `Início às ${e(item.time)}` : "Dia inteiro"} · ${(item.participantIds || []).length ? `${item.participantIds.length} ${item.participantIds.length === 1 ? "participante" : "participantes"}` : "Empresa"}</small></span>${icon("arrow")}</button>`;
      const tabs = `<div class="toolbar calendar-toolbar"><div class="tab-list" role="group" aria-label="Conteúdo do cronograma">${[
        ["agenda", "Agenda geral", "calendar"],
        ["tasks", "Tarefas", "tasks"]
      ]
        .filter(([id]) => id !== "tasks" || canSeeTasks)
        .map(
          ([id, label, name]) =>
            `<button type="button" class="${(general ? "agenda" : "tasks") === id ? "active" : ""}" data-action="calendar-mode" data-id="${id}" aria-pressed="${(general ? "agenda" : "tasks") === id}">${icon(name)}${label}</button>`
        )
        .join("")}</div>${button("Hoje", "calendar-today", "", "", "calendar")}</div>`;
      if (!general)
        return (
          tabs +
          `<section class="panel agenda-task-panel"><div class="toolbar"><h2>Tarefas do dia</h2><div class="calendar-navigation"><button type="button" class="icon-button" data-action="day-prev" aria-label="Dia anterior">${icon("back")}</button><label class="visually-hidden" for="calendar-date">Data das tarefas</label><input type="date" id="calendar-date" class="period-select" value="${e(selected)}"><button type="button" class="icon-button" data-action="day-next" aria-label="Próximo dia">${icon("arrow")}</button></div></div>${dayTasks.map((task) => `<button type="button" class="agenda-task" data-action="task-detail" data-id="${e(task.id)}"><time>${e(task.time)}</time><span><strong>${e(task.title)}</strong><small>${e(this.model.employee(task.employeeId)?.name)} · ${e(task.location)}</small></span>${statusBadge(task.status)}${icon("arrow")}</button>`).join("") || empty("Nenhuma tarefa neste dia", "Selecione outra data para consultar a programação.", "calendar")}</section>`
        );
      return (
        tabs +
        `<div class="monthly-layout"><section class="panel month-panel" aria-label="Calendário mensal"><div class="month-toolbar"><h2>${e(monthLabel)}</h2><div><button type="button" class="icon-button" data-action="month-prev" aria-label="Mês anterior">${icon("back")}</button><button type="button" class="icon-button" data-action="month-next" aria-label="Próximo mês">${icon("arrow")}</button></div></div><div class="month-weekdays" aria-hidden="true">${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => `<span>${d}</span>`).join("")}</div><div class="month-grid">${dates
          .map((iso) => {
            const records = events.filter((x) => x.date === iso);
            return `<button type="button" class="month-day ${iso.slice(0, 7) !== state.calendarMonth.slice(0, 7) ? "outside" : ""} ${iso === this.model.today ? "is-today" : ""} ${iso === selected ? "selected" : ""}" data-action="calendar-day" data-id="${iso}" aria-label="${e(date(iso, true))}${iso === this.model.today ? ", hoje" : ""}, ${records.length} ${records.length === 1 ? "compromisso" : "compromissos"}" aria-pressed="${iso === selected}"><span class="day-number">${Number(iso.slice(-2))}</span><span class="month-markers">${records
              .slice(0, 2)
              .map(
                (item) =>
                  `<span class="month-event ${item.type === "holiday" ? "holiday" : ""}"><i></i><span>${e(item.title)}</span></span>`
              )
              .join("")}${records.length > 2 ? `<small>+${records.length - 2}</small>` : ""}</span></button>`;
          })
          .join(
            ""
          )}</div><div class="month-legend"><span><i class="event-dot"></i>Compromisso</span><span><i class="event-dot holiday"></i>Feriado</span><span class="muted">Clique em um dia para ver detalhes.</span></div></section><aside class="panel selected-day"><div class="section-eyebrow">${icon("calendar")}${selected === this.model.today ? "Hoje" : "Dia selecionado"}</div><h2>${e(date(selected, true))}</h2><div class="selected-day-events">${dayEvents.map(entry).join("") || '<p class="muted">Sem compromissos da empresa neste dia.</p>'}</div><button type="button" class="button button-dark" data-action="calendar-mode" data-id="tasks">${icon("tasks")}Ver tarefas do dia <span class="button-count">${dayTasks.length}</span></button>${state.role === "manager" ? button("Adicionar compromisso", "new-event", "", "", "plus") : ""}</aside></div>`
      );
    }
  });
})();
