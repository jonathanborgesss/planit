(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  const { input, actions } = window.PlanIT.dialogUI;
  Object.assign(window.PlanIT.DashboardDialogs.prototype, {
    newTask() {
      const schedule = window.PlanIT.localSchedule();
      const materials = this.model.data.materials.map((m) => `
        <div class="material-row">
          <label class="material-check"><input type="checkbox" name="materials" value="${e(m.id)}" data-quantity-toggle>
            <span>${e(m.name)}<small>${e(m.unit)}</small></span>
          </label>
          <label class="visually-hidden" for="task-qty-${e(m.id)}">Quantidade prevista de ${e(m.name)}</label>
          <input class="form-control" id="task-qty-${e(m.id)}" name="quantity-${e(m.id)}" type="number" value="1" min="1" max="2147483647" step="1" required disabled>
        </div>`).join("") || '<p class="muted">O catálogo ainda não tem materiais disponíveis.</p>';
      return `<form data-form="task" class="task-create-form"><fieldset class="form-section"><legend>${icon("tasks")}Atividade</legend><div class="dialog-fields"><div class="full-width"><label for="task-title">Título da tarefa</label><input class="form-control" id="task-title" name="title" placeholder="Ex.: Inspeção da linha de produção" maxlength="100" required></div><div class="full-width"><label for="task-description">O que precisa ser feito?</label><textarea class="form-control" id="task-description" name="description" placeholder="Descreva a atividade e as orientações…" maxlength="127" required></textarea></div><div><label for="task-worker">Funcionário responsável</label><select class="form-select" id="task-worker" name="employeeId" required><option value="">Selecione o funcionário</option>${this.model
        .employees({ peopleStatus: "active" })
        .map((p) => `<option value="${e(p.id)}">${e(p.name)}</option>`)
        .join(
          ""
        )}</select></div><div><label for="task-priority">Prioridade</label><select class="form-select" id="task-priority" name="priority"><option value="normal">Normal</option><option value="high">Alta</option><option value="low">Baixa</option></select></div><div class="full-width">${input("task-location", "location", "Local da atividade", "text", "", 'placeholder="Ex.: Unidade Central" maxlength="100"')}</div></div></fieldset><fieldset class="form-section"><legend>${icon("calendar")}Programação</legend><div class="schedule-fields">${input("task-date", "date", "Data de início", "date", schedule.date, "required")}${input("task-time", "time", "Horário de início", "time", schedule.time, 'step="60" required')}${input("task-end-date", "endDate", "Data de término prevista", "date", schedule.date, "required")}${input("task-end-time", "endTime", "Horário de término previsto", "time", "", 'step="60" required')}</div><p class="form-helper">O término previsto deve ser posterior ao início programado.</p></fieldset><details class="materials-picker"><summary>${icon("materials")}Materiais necessários <span class="muted">(opcional)</span>${icon("chevron")}</summary><p class="form-helper">Informe a quantidade prevista em números inteiros. O estoque permanece disponível.</p><div class="material-checks planned-materials">${materials}</div></details>${actions("Revisar tarefa")}</form>`;
    },
    taskDetail(id, state) {
      const task = this.model.task(id);
      const worker = this.model.employee(task.employeeId);
      const blocked = this.model.blocked(id);
      const requests = this.model.canUse(state.role, "requests")
        ? this.model.data.requests.filter((r) => r.taskId === id && this.model.requestStatus(r) !== "received")
        : [];
      let controls = "";
      if (state.role === "employee") {
        // Funcionário logado pode Iniciar OU Concluir sua tarefa pelo site
        if (task.status === "doing") {
          controls += `<button type="button" class="button button-soft" data-action="pause-task-dialog" data-id="${e(id)}">${icon("pause")}Pausar tarefa</button>`;
          controls += `<button type="button" class="button button-dark" data-action="status" data-id="${e(id)}" data-status="done">${icon("check")}Concluir tarefa</button>`;
        } else if (task.status === "deferred") {
          controls += `<button type="button" class="button button-dark" disabled title="Tarefas adiadas não podem ser iniciadas diretamente. Aguarde o prazo ou reagende.">${icon("play")}Iniciar tarefa (Adiada)</button>`;
          controls += button("Reagendar", "reschedule", id, "", "calendar");
        } else if (!["done", "refused", "cancelled"].includes(task.status)) {
          controls += `<button type="button" class="button button-dark" data-action="status" data-id="${e(id)}" data-status="doing">${icon("play")}${task.status === "paused" ? "Retomar tarefa" : "Iniciar tarefa"}</button>`;
        }
      } else if (state.role === "manager") {
        // Gestor / Admin: apenas gerencia (Reagendar ou Cancelar), sem botões operacionais de trabalhador
        if (!["done", "refused", "cancelled"].includes(task.status)) {
          controls += button("Reagendar", "reschedule", id, "", "calendar");
          controls += `<button type="button" class="button button-soft" data-action="delete-task" data-id="${e(id)}">${icon("trash")}Cancelar tarefa</button>`;
        }
      }
      if (blocked)
        controls = controls
          .replaceAll(
            'data-status="doing"',
            'data-status="doing" disabled title="Confirme o recebimento dos materiais primeiro"'
          )
          .replaceAll('data-status="done"', 'data-status="done" disabled title="Há materiais pendentes"');
      return `<div class="d-flex align-items-center justify-content-between gap-3">${statusBadge(task.status)}${priority(task.priority)}</div><h3 class="detail-title">${e(task.title)}</h3>${blocked ? `<div class="request-alert">${icon("alert")}Há materiais pendentes. Confirme o recebimento para liberar a execução.</div>` : ""}<p class="dialog-description">${e(task.description || "Sem descrição adicional.")}</p><dl class="detail-grid"><div><dt>Responsável</dt><dd class="person-cell">${avatar(worker)}${e(worker?.name || task.employeeName || "Não atribuído")}</dd></div><div><dt>Início previsto</dt><dd>${e(date(task.date, true))} · ${e(task.time)}</dd></div>${task.endTime ? `<div><dt>Término previsto</dt><dd>${e(date(task.date, true))} · ${e(task.endTime)}</dd></div>` : ""}${task.startedAt ? `<div><dt>Início registrado</dt><dd>${e(datetime(task.startedAt))}</dd></div>` : ""}${task.completedAt ? `<div><dt>Conclusão registrada</dt><dd>${e(datetime(task.completedAt))}</dd></div>` : ""}<div><dt>Local</dt><dd>${e(task.location || "Não informado")}</dd></div><div><dt>Identificação</dt><dd>${e(task.id)}</dd></div></dl><div class="task-timer ${task.status === "doing" ? "is-running" : ""}"><span class="timer-symbol">${icon("clock")}</span><div><span>${task.status === "doing" ? "Cronômetro em execução" : "Tempo registrado"}</span><strong data-task-timer="${e(task.id)}">00:00:00</strong><span data-task-paused="${e(task.id)}" style="font-size: 0.85em; opacity: 0.85; margin-left: 8px; color: var(--text-muted, #6c757d); font-weight: normal; display: none;"></span></div>${task.status === "doing" ? '<span class="timer-live-dot" aria-label="Em execução"></span>' : ""}</div>${controls ? `<div class="task-actions">${controls}</div>` : ""}<section class="detail-section"><h3>Materiais da atividade</h3>${
        this.model.taskMaterials(task)
          .map((m) => {
            const quantity = m.quantity != null ? `Quantidade prevista: ${m.quantity} ${m.unit || ""}` : m.unit;
            return `<div class="material-row"><span>${e(m.name || m.id)}${quantity ? `<small>${e(quantity)}</small>` : ""}</span>${this.model.canUse(state.role, "materials") && m.stock != null ? badge(`${m.stock} ${m.unit || ""} na empresa`, m.stock > 0 ? "neutral" : "red") : ""}</div>`;
          })
          .join("") || '<p class="muted">Esta tarefa não tem materiais específicos.</p>'
      }${this.model.canRequestMaterials(task) && this.model.canUse(state.role, "requestCreate") ? `<div class="mt-3">${button("Solicitar material faltante", "new-request", id, "", "materials")}</div>` : ""}${requests.map((r) => `<div class="material-row"><span>Pedido ${e(r.id)}</span><button type="button" class="text-action" data-action="request-detail" data-id="${e(r.id)}">${requestBadge(this.model.requestStatus(r))} →</button></div>`).join("")}</section><section class="detail-section"><h3>Histórico da tarefa</h3><ol class="timeline">${[
        ...task.history
      ]
        .reverse()
        .map((h) => `<li>${e(h.text)}<small>${e(datetime(h.at))}</small></li>`)
        .join("")}</ol></section>`;
    },
    reschedule(id) {
      const t = this.model.task(id);
      return `<p class="dialog-description">Reagende <strong>${e(t.title)}</strong>. A tarefa voltará a aguardar confirmação.</p><form data-form="reschedule" data-id="${e(id)}"><div class="dialog-fields">${input("new-date", "date", "Data de início", "date", t.date, "required")}${input("new-time", "time", "Horário de início", "time", t.time, 'step="60" required')}${input("new-end-date", "endDate", "Data de término prevista", "date", t.endDate || t.date, "required")}${input("new-end-time", "endTime", "Horário de término previsto", "time", t.endTime || "", 'step="60" required')}</div><p class="form-helper">O término previsto deve ser posterior ao início programado.</p>${actions("Salvar reagendamento")}</form>`;
    },
    pauseTask(id) {
      const task = this.model.task(id);
      return `
        <form data-form="task-pause" data-id="${e(id)}">
          <p class="dialog-description">Pausar execução da tarefa <strong>${e(task?.title || id)}</strong>.</p>
          <div class="dialog-fields">
            <div class="full-width">
              <label for="pause-reason">Motivo da pausa (Catálogo Obrigatório)</label>
              <select class="form-select" id="pause-reason" name="idMotivoPausa" required>
                <option value="">Selecione o motivo...</option>
                <option value="1">Falta de material</option>
                <option value="2">Problema com equipamento</option>
                <option value="3">Necessidade pessoal</option>
                <option value="4">Material defeituoso</option>
                <option value="5">Outros</option>
              </select>
            </div>
            <div class="full-width">
              <label for="pause-details">Observação / Justificativa detalhada</label>
              <textarea class="form-control" id="pause-details" name="motivoPausa" rows="3" maxlength="255" placeholder="Descreva brevemente o problema ou motivo..."></textarea>
            </div>
          </div>
          ${actions("Confirmar Pausa")}
        </form>
      `;
    },
    filter(state) {
      return `<form data-form="filters"><div class="dialog-fields"><div><label for="filter-status">Situação</label><select class="form-select" name="status" id="filter-status"><option value="">Todas</option>${Object.entries(
        window.PlanIT.taskStatuses
      )
        .map(([id, s]) => `<option value="${id}"${state.status === id ? " selected" : ""}>${e(s.label)}</option>`)
        .join(
          ""
        )}<option value="blocked"${state.status === "blocked" ? " selected" : ""}>Aguardando material</option></select></div><div><label for="filter-priority">Prioridade</label><select class="form-select" name="priority" id="filter-priority"><option value="">Todas</option>${[
        ["high", "Alta"],
        ["normal", "Normal"],
        ["low", "Baixa"]
      ]
        .map(([id, name]) => `<option value="${id}"${state.priority === id ? " selected" : ""}>${name}</option>`)
        .join("")}</select></div>${
        state.role !== "employee"
          ? `<div class="full-width"><label for="filter-worker">Funcionário</label><select class="form-select" id="filter-worker" name="employee"><option value="">Todos</option>${this.model
              .employees()
              .map(
                (p) => `<option value="${e(p.id)}"${state.employee === p.id ? " selected" : ""}>${e(p.name)}</option>`
              )
              .join("")}</select></div>`
          : ""
      }</div><div class="dialog-actions">${button("Limpar filtros", "clear-filters")}<button type="submit" class="button button-dark">Aplicar filtros</button></div></form>`;
    }
  });
})();
