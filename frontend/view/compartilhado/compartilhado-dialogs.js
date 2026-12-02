(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  const { input, actions } = window.PlanIT.dialogUI;
  Object.assign(window.PlanIT.DashboardDialogs.prototype, {
    search() {
      return '<label class="visually-hidden" for="global-search">Pesquisar na plataforma</label><input class="global-search" type="search" id="global-search" placeholder="Digite para pesquisar…" autocomplete="off"><div id="global-search-results"></div>';
    },
    searchResults(query, state) {
      const q = query.trim().toLocaleLowerCase("pt-BR");
      const results = [];
      this.model
        .tasks({ role: state.role, period: "all" })
        .filter((t) => !q || `${t.title} ${t.id}`.toLocaleLowerCase("pt-BR").includes(q))
        .slice(0, q ? 5 : 3)
        .forEach((t) =>
          results.push({ title: t.title, caption: `${t.id} · Tarefa`, icon: "tasks", action: "task-detail", id: t.id })
        );
      if (q && state.role === "manager")
        this.model.data.employees
          .filter((p) => p.name.toLocaleLowerCase("pt-BR").includes(q))
          .slice(0, 3)
          .forEach((p) =>
            results.push({
              title: p.name,
              caption: `${p.department} · Funcionário`,
              icon: "people",
              action: "employee-detail",
              id: p.id
            })
          );
      if (q && this.model.canUse(state.role, "materials"))
        this.model.data.materials
          .filter((m) => m.name.toLocaleLowerCase("pt-BR").includes(q))
          .slice(0, 3)
          .forEach((m) =>
            results.push({
              title: m.name,
              caption: `${m.stock} ${m.unit} · Material`,
              icon: "materials",
              action: "go-material",
              id: m.name
            })
          );
      return (
        results
          .map(
            (r) =>
              `<button type="button" class="search-result" data-action="${r.action}" data-id="${e(r.id)}">${icon(r.icon)}<span>${e(r.title)}<small>${e(r.caption)}</small></span></button>`
          )
          .join("") || empty("Nenhum resultado", "Tente outra palavra ou identificação.", "search")
      );
    },
    viewSchedule(data) {
      if (!data) return `<p class="muted">Informações de escala não disponíveis.</p>`;
      const estado = data.estadoOperacional || {};
      const escala = data.escalaHoje || {};
      const horario = escala.horario || {
        horaInicio: escala.startTime ? String(escala.startTime).substring(0, 5) : "",
        horaFim: escala.endTime ? String(escala.endTime).substring(0, 5) : "",
        horaInicioAlmoco: escala.lunchStartTime ? String(escala.lunchStartTime).substring(0, 5) : "",
        duracaoAlmocoMinutos: escala.lunchDurationMinutes || 0,
        minutosEfetivos: escala.plannedMinutes || 0
      };
      const statusLabels = {
        "Trabalhando": ["Trabalhando", "green"],
        "Fora do expediente": ["Fora do expediente", "neutral"],
        "Em horário de almoço": ["Em horário de almoço", "orange"],
        "Em folga": ["Em folga", "blue"],
        "Em férias remuneradas": ["Em férias remuneradas", "purple"]
      };
      const [stText, stBadge] = statusLabels[estado.estado] || [estado.estado || "Não definido", "neutral"];

      return `
        <div class="schedule-modal-content">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; padding:0.75rem; background:var(--color-surface-subtle, rgba(128,128,128,0.08)); border:1px solid var(--color-border, #eee); border-radius:8px;">
            <div>
              <strong>Estado Operacional Atual</strong>
              <div style="margin-top:4px;">${badge(stText, stBadge)}</div>
            </div>
            <div style="text-align:right;">
              <small class="muted">Origem: ${e(estado.origem || "Calculado")}</small>
              <div style="font-size:0.85rem; color:#666;">${e(estado.dataHoraAtual || "")}</div>
            </div>
          </div>

          <fieldset class="form-section">
            <legend>${icon("calendar")} Horário de Hoje (${e(escala.data || escala.date || "Hoje")})</legend>
            <div class="detail-grid">
              <div><dt>Situação do Dia</dt><dd><strong>${escala.type === "FOLGA" ? "Folga" : (escala.type === "FERIADO" ? "Feriado" : (escala.type === "FERIAS" ? "Férias" : "Dia Útil"))}</strong></dd></div>
              <div><dt>Horário do Turno</dt><dd>${horario.horaInicio ? `${horario.horaInicio} às ${horario.horaFim} (${e(escala.scheduleName || "Comercial")})` : "Sem turno cadastrado"}</dd></div>
              <div><dt>Intervalo de Almoço</dt><dd>${horario.horaInicioAlmoco ? `${horario.horaInicioAlmoco} (${horario.duracaoAlmocoMinutos} min)` : "Sem intervalo"}</dd></div>
              <div><dt>Carga Horária Efetiva</dt><dd>${horario.minutosEfetivos ? `${Math.floor(horario.minutosEfetivos / 60)}h ${horario.minutosEfetivos % 60}m` : "—"}</dd></div>
            </div>
          </fieldset>

          ${Array.isArray(data.feriadosProximos) && data.feriadosProximos.length ? `
            <fieldset class="form-section" style="margin-top:1rem;">
              <legend>${icon("calendar")} Próximos Feriados</legend>
              <ul style="margin:0; padding-left:1.2rem; font-size:0.9rem;">
                ${data.feriadosProximos.map(f => `<li><strong>${f.data}:</strong> ${e(f.nome)} ${f.nacional ? "(Nacional)" : ""}</li>`).join("")}
              </ul>
            </fieldset>
          ` : ""}
        </div>
      `;
    }
  });
})();
