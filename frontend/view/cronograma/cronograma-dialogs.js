(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  const { input, actions } = window.PlanIT.dialogUI;
  Object.assign(window.PlanIT.DashboardDialogs.prototype, {
    eventForm(id = "", anchor = this.model.today) {
      const item = this.model.data.events.find((x) => x.id === id) || {
        title: "",
        date: anchor,
        time: "",
        type: "meeting",
        description: ""
      };
      const selected = new Set(item.participantIds || []);
      const employees = this.model.employees().filter((employee) => employee.active || selected.has(employee.id));
      const participants = employees.map((employee) => `
        <label class="participant-option" data-participant-option>
          <input type="checkbox" class="form-check-input" name="participantIds" value="${e(employee.id)}"${selected.has(employee.id) ? " checked" : ""}>
          <span>${e(employee.name)}</span>
        </label>`).join("");
      return `<p class="dialog-description">O compromisso e os participantes serão salvos na agenda deste navegador.</p><form data-form="event" data-id="${e(id)}"><div class="dialog-fields"><div class="full-width">${input("event-title", "title", "Título", "text", item.title, 'maxlength="120" required')}</div><div><label for="event-type">Tipo</label><select class="form-select" id="event-type" name="type">${[
        ["meeting", "Reunião"],
        ["notice", "Compromisso"],
        ["holiday", "Feriado / folga da empresa"]
      ]
        .map(([v, l]) => `<option value="${v}"${v === item.type ? " selected" : ""}>${l}</option>`)
        .join(
          ""
        )}</select></div>${input("event-date", "date", "Data", "date", item.date, "required")}${input("event-time", "time", "Horário de início (opcional)", "time", item.time, 'step="60"')}<div class="full-width"><label for="event-description">Descrição (opcional)</label><textarea class="form-control" id="event-description" name="description" maxlength="1500">${e(item.description)}</textarea></div></div>
        <fieldset class="form-section participants-fieldset"><legend>Participantes (opcional)</legend>
          ${participants ? `${input("participant-search", "participantSearch", "Buscar funcionário", "search", "", 'autocomplete="off" aria-controls="participants-list"')}
            <div id="participants-list" class="participants-list">${participants}</div>
            <p id="participants-empty" class="muted" hidden>Nenhum funcionário encontrado.</p>
            <p id="participants-count" class="form-helper" aria-live="polite">Selecionados: ${selected.size}</p>` : '<p class="form-helper">Nenhum funcionário disponível.</p>'}
        </fieldset>${actions("Revisar compromisso")}</form>`;
    },
    eventDetail(id, state) {
      const item = this.model.data.events.find((x) => x.id === id);
      const names = (item.participantIds || []).map((pid) => this.model.employee(pid)?.name).filter(Boolean);
      return `<div class="section-eyebrow">${icon(item.type === "holiday" ? "sun" : "calendar")}Agenda da empresa</div><h3 class="detail-title">${e(item.title)}</h3><dl class="detail-grid"><div><dt>Data</dt><dd>${e(date(item.date, true))}</dd></div><div><dt>Horário de início</dt><dd>${e(item.time || "Dia inteiro")}</dd></div>${names.length ? `<div><dt>Participantes</dt><dd><ul class="participant-names">${names.map((name) => `<li>${e(name)}</li>`).join("")}</ul></dd></div>` : ""}</dl><p class="dialog-description">${e(item.description || "Sem descrição adicional.")}</p>${state.role === "manager" ? `<div class="dialog-actions">${button("Editar compromisso", "edit-event", id, "", "edit")}</div>` : ""}`;
    }
  });
})();
