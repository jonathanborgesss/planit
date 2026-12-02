(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  const { input, actions, suggest } = window.PlanIT.dialogUI;
  const { employeePermissions } = window.PlanIT;
  Object.assign(window.PlanIT.DashboardDialogs.prototype, {
    employeePermissions(id, backendPermissoes) {
      const person = this.model.employee(id);
      
      // Se tivermos a lista completa de permissoes granulares do backend
      if (Array.isArray(backendPermissoes) && backendPermissoes.length > 0) {
        const modulos = {};
        for (const p of backendPermissoes) {
          const mod = p.modulo || "Outros";
          if (!modulos[mod]) modulos[mod] = [];
          modulos[mod].push(p);
        }

        const sections = Object.entries(modulos).map(([modulo, items]) => {
          const rows = items.map((p) => {
            const isChecked = Boolean(p.concedida);
            return `<div class="permission-row" style="padding: 0.6rem 0; border-bottom: 1px solid var(--color-border-subtle, #eee);">
              <div class="permission-copy" style="flex: 1;">
                <div style="display:flex; align-items:center; gap: 0.5rem;">
                  <strong id="perm-title-${p.idPermissao}">${e(p.nome)}</strong>
                  <small style="padding: 2px 6px; border-radius: 4px; font-size: 0.72rem; background: ${p.origem === 'INDIVIDUAL' ? '#e3f2fd' : '#f5f5f5'}; color: ${p.origem === 'INDIVIDUAL' ? '#0d47a1' : '#616161'};">
                    ${p.origem === 'INDIVIDUAL' ? 'Customizada' : 'Perfil'}
                  </small>
                </div>
                <p id="perm-desc-${p.idPermissao}" style="margin: 2px 0 0; font-size: 0.85rem; color: #666;">${e(p.descricao || p.codigo)}</p>
                <code style="font-size: 0.75rem; color: #888;">${e(p.codigo)}</code>
              </div>
              <button type="button" class="permission-switch" role="switch" aria-checked="${isChecked}"
                aria-labelledby="perm-title-${p.idPermissao}" aria-describedby="perm-desc-${p.idPermissao}"
                data-action="toggle-backend-permission" data-id="${e(id)}" data-permission-id="${p.idPermissao}" data-permission-code="${e(p.codigo)}">
                <span class="permission-switch-track" aria-hidden="true"></span>
              </button>
            </div>`;
          }).join("");

          return `<section style="margin-bottom: 1.25rem;">
            <h4 style="margin: 0 0 0.5rem; color: var(--color-primary, #004b87); font-size: 0.95rem; border-bottom: 2px solid var(--color-primary, #004b87); padding-bottom: 4px;">
              ${e(modulo)} (${items.length})
            </h4>
            ${rows}
          </section>`;
        }).join("");

        return `<div class="permissions-panel" style="max-height: 65vh; overflow-y: auto; padding-right: 8px;">
          <p style="font-size: 0.85rem; color: #555; margin-bottom: 1rem;">
            Ajuste as permissões individuais de <strong>${e(person?.name || "colaborador")}</strong>. Permissões customizadas sobrescrevem as permissões padrão do perfil.
          </p>
          ${sections}
          <div class="dialog-actions" style="position: sticky; bottom: 0; background: white; padding-top: 0.75rem; border-top: 1px solid #ddd; margin-top: 1rem;">
            ${button("Voltar ao perfil", "employee-detail", id)}
            ${button("Salvar", "save-employee-permissions", id, "button-primary", "check")}
          </div>
        </div>`;
      }

      // Fallback para permissoes legadas caso backend indisponivel
      const rows = (permissions) => permissions.map(([key, config]) => {
        const enabled = this.model.employeePermission(person, key);
        const required = (config.requires || []).map((area) => employeePermissions[area].label);
        return `<div class="permission-row">
          <div class="permission-copy">
            <strong id="permission-${key}">${e(config.label)}</strong>
            <p id="permission-description-${key}">${e(config.description)}${required.length ? ` Requer acesso a ${e(required.join(" e "))}.` : ""}</p>
          </div>
          <button type="button" class="permission-switch" role="switch" aria-checked="${enabled}"
            aria-labelledby="permission-${key}" aria-describedby="permission-description-${key}"
            data-action="toggle-permission" data-id="${e(id)}" data-permission="${key}">
            <span class="permission-switch-track" aria-hidden="true"></span>
          </button>
        </div>`;
      }).join("");
      const permissions = Object.entries(employeePermissions);
      return `<div class="permissions-panel">
        <section aria-labelledby="permission-areas"><h3 id="permission-areas">Áreas do sistema</h3>
          ${rows(permissions.filter(([, config]) => !config.requires))}
        </section>
        <section aria-labelledby="permission-actions"><h3 id="permission-actions">Ações do funcionário</h3>
          ${rows(permissions.filter(([, config]) => config.requires))}
        </section>
        <div class="dialog-actions">
          ${button("Voltar ao perfil", "employee-detail", id)}
        </div>
      </div>`;
    },
    manageEmployeeSchedule(id, data) {
      const p = this.model.employee(id);
      const horarios = data.horarios || [];
      const escala = data.escala || [];
      const salario = data.salario || [];
      const excecoes = data.excecoes || [];
      const idFunc = data.idFunc;

      const diasNomes = ["", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado", "Domingo"];

      // Montar mapa do dia da semana para o idHorario atual
      const mapaEscala = {};
      for (const item of escala) {
        if (item.diaSemana) mapaEscala[item.diaSemana] = item.idHorario;
      }

      // Renderizar seletores de dia da semana
      const rowsDias = [1, 2, 3, 4, 5, 6, 7].map((dia) => {
        const idHorarioAtual = mapaEscala[dia] || 0;
        const opts = [
          `<option value="0"${idHorarioAtual === 0 ? " selected" : ""}>Folga Semanal</option>`,
          ...horarios.map(h => `<option value="${h.idHorario}"${idHorarioAtual === h.idHorario ? " selected" : ""}>${e(h.nome)} (${h.horaInicioTurno ? h.horaInicioTurno.substring(0, 5) : ""} - ${h.horaFimTurno ? h.horaFimTurno.substring(0, 5) : ""})</option>`)
        ].join("");

        return `<div style="display:flex; justify-content:space-between; align-items:center; padding:0.4rem 0; border-bottom:1px solid #f0f0f0;">
          <span style="font-weight: 500; min-width: 120px;">${diasNomes[dia]}</span>
          <select class="form-control schedule-day-select" data-day="${dia}" style="max-width: 280px; padding: 4px 8px; font-size: 0.88rem;">
            ${opts}
          </select>
        </div>`;
      }).join("");

      // Salario atual
      const salarioAtual = (salario.length > 0 && salario[0].valorHora)
        ? `R$ ${Number(salario[0].valorHora).toFixed(2).replace(".", ",")}/h`
        : "Não cadastrado";

      // Excecoes ativas
      const rowsExcecoes = excecoes.map(exc => `
        <tr style="border-bottom: 1px solid #eee;">
          <td style="padding: 6px;">${e(exc.dataExcecao)}</td>
          <td style="padding: 6px;">${badge(exc.tipoExcecao || "Folga", "blue")}</td>
          <td style="padding: 6px;">${e(exc.motivo || "—")}</td>
          <td style="padding: 6px; text-align: right;">
            <button class="button button-danger" style="padding: 2px 8px; font-size: 0.75rem;" type="button"
              data-action="cancel-schedule-exception" data-id="${e(id)}" data-exception-id="${exc.idExcecaoEscala}">
              Cancelar
            </button>
          </td>
        </tr>
      `).join("") || '<tr><td colspan="4" class="muted" style="text-align:center; padding:12px;">Nenhuma exceção cadastrada.</td></tr>';

      return `
        <div class="schedule-management-panel" style="max-height: 70vh; overflow-y: auto; padding-right: 6px;">
          <!-- 1. Escala Semanal Padrao -->
          <fieldset class="form-section mb-3">
            <legend>${icon("calendar")} Escala Semanal Padrão</legend>
            <p style="font-size:0.85rem; color:#666; margin-top:0;">Defina o turno diário de trabalho ou marque como folga.</p>
            <div style="margin-bottom: 1rem;">
              ${rowsDias}
            </div>
            <div style="text-align:right;">
              ${button("Salvar Escala Semanal", "save-employee-weekly-schedule", id, "button-primary", "check")}
            </div>
          </fieldset>

          <!-- 2. Remuneracao por Hora -->
          <fieldset class="form-section mb-3">
            <legend>${icon("clock")} Remuneração / Taxa Horária</legend>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.75rem; background:#f8f9fa; padding:8px 12px; border-radius:6px;">
              <span>Valor vigente atual:</span>
              <strong style="font-size:1.05rem; color:var(--color-primary, #004b87);">${salarioAtual}</strong>
            </div>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 0.75rem;">
              <div>
                <label for="new-hourly-rate" style="font-size:0.82rem; font-weight:600;">Novo valor (R$/hora)</label>
                <input class="form-control" type="number" step="0.50" min="0" id="new-hourly-rate" placeholder="Ex: 35.00">
              </div>
              <div>
                <label for="rate-effective-date" style="font-size:0.82rem; font-weight:600;">Início da Vigência</label>
                <input class="form-control" type="date" id="rate-effective-date" value="${new Date().toISOString().slice(0, 10)}">
              </div>
            </div>
            <div style="margin-bottom: 0.75rem;">
              <label for="rate-reason" style="font-size:0.82rem; font-weight:600;">Motivo da alteração</label>
              <input class="form-control" type="text" id="rate-reason" placeholder="Ex: Dissídio anual, promoção de cargo" maxlength="150">
            </div>
            <div style="text-align:right;">
              ${button("Atualizar Taxa Horária", "save-employee-salary", id, "button-primary", "check")}
            </div>
          </fieldset>

          <!-- 3. Excecoes Pontuais -->
          <fieldset class="form-section mb-3">
            <legend>${icon("alert")} Exceções de Escala (Atestado / Férias / Troca)</legend>
            <div style="display:grid; grid-template-columns: 1fr 1fr 1.5fr auto; gap: 8px; align-items:end; margin-bottom: 0.75rem;">
              <div>
                <label for="exception-date" style="font-size:0.82rem; font-weight:600;">Data</label>
                <input class="form-control" type="date" id="exception-date" value="${new Date().toISOString().slice(0, 10)}">
              </div>
              <div>
                <label for="exception-type" style="font-size:0.82rem; font-weight:600;">Tipo</label>
                <select class="form-control" id="exception-type">
                  <option value="FOLGA">Folga Pontual</option>
                  <option value="FERIAS">Férias</option>
                  <option value="ATESTADO">Atestado Médico</option>
                  <option value="TURNO_EXTRA">Turno Extra</option>
                </select>
              </div>
              <div>
                <label for="exception-reason" style="font-size:0.82rem; font-weight:600;">Motivo</label>
                <input class="form-control" type="text" id="exception-reason" placeholder="Motivo da ausência/troca">
              </div>
              <div>
                ${button("Adicionar", "add-schedule-exception", id, "button", "plus")}
              </div>
            </div>
            <table style="width:100%; border-collapse:collapse; font-size:0.85rem; margin-top:8px;">
              <thead>
                <tr style="border-bottom: 2px solid #ddd; text-align: left;">
                  <th style="padding: 6px;">Data</th>
                  <th style="padding: 6px;">Tipo</th>
                  <th style="padding: 6px;">Motivo</th>
                  <th style="padding: 6px; text-align: right;">Ação</th>
                </tr>
              </thead>
              <tbody>
                ${rowsExcecoes}
              </tbody>
            </table>
          </fieldset>

          <!-- 4. Horas Extras -->
          <fieldset class="form-section mb-3">
            <legend>${icon("clock")} Lançar Horas Extras</legend>
            <div style="display:grid; grid-template-columns: 1fr 1fr 1fr 1.5fr auto; gap: 8px; align-items:end;">
              <div>
                <label for="overtime-date" style="font-size:0.82rem; font-weight:600;">Data</label>
                <input class="form-control" type="date" id="overtime-date" value="${new Date().toISOString().slice(0, 10)}">
              </div>
              <div>
                <label for="overtime-minutes" style="font-size:0.82rem; font-weight:600;">Minutos</label>
                <input class="form-control" type="number" step="15" min="15" id="overtime-minutes" value="60">
              </div>
              <div>
                <label for="overtime-percentage" style="font-size:0.82rem; font-weight:600;">Adicional %</label>
                <input class="form-control" type="number" step="10" min="0" id="overtime-percentage" value="50">
              </div>
              <div>
                <label for="overtime-reason" style="font-size:0.82rem; font-weight:600;">Motivo</label>
                <input class="form-control" type="text" id="overtime-reason" placeholder="Demanda urgente">
              </div>
              <div>
                ${button("Lançar", "add-overtime", id, "button-primary", "plus")}
              </div>
            </div>
          </fieldset>

          <div class="dialog-actions" style="margin-top: 1rem;">
            ${button("Voltar ao perfil", "employee-detail", id)}
          </div>
        </div>
      `;
    },
    employeeDetail(id, state) {
      const p = this.model.employee(id);
      const tasks = this.model.data.tasks.filter((t) => t.employeeId === id);
      const device = this.model.data.devices.find((d) => (d.employeeId && (d.employeeId === id || d.employeeId === p.codigoMatricula)) || (d.idFuncionario && (d.idFuncionario === p.idFuncionario || d.idFuncionario === p.id))) || null;
      const doing = tasks.filter((t) => t.status === "doing").length,
        done = tasks.filter((t) => t.status === "done").length;
      return `<div class="employee-profile-heading">${avatar(p, "avatar-xl")}<div><h3 class="detail-title mb-1">${e(p.name)}</h3><p class="muted mb-0">${e(p.job)}</p></div></div><div class="profile-highlights"><div>${icon("devices")}<strong>${device ? (device.online ? "Conectado" : "Conectado USB") : "Sem dispositivo"}</strong><small>${e(this.model.deviceName(device?.id) || "ESP32 PlanIT")}</small></div><div>${icon("play")}<strong>${doing}</strong><small>em execução</small></div><div>${icon("check")}<strong>${done}</strong><small>concluídas</small></div></div><dl class="detail-grid"><div><dt>${icon("requests")}E-mail</dt><dd>${e(p.email)}</dd></div><div><dt>${icon("phone")}Telefone</dt><dd>${e(p.phone || "Não informado")}</dd></div><div><dt>${icon("people")}Setor</dt><dd>${e(p.department)}</dd></div><div><dt>${icon("calendar")}Cadastro</dt><dd>${e(date(p.createdAt, true))}</dd></div><div><dt>${icon("devices")}Dispositivo</dt><dd>${e(this.model.deviceName(device?.id) || "ESP32 PlanIT (Bancada)")}</dd></div><div><dt>${icon("shield")}Situação</dt><dd>${p.active ? badge("Ativo", "green") : badge("Desativado", "neutral")}</dd></div></dl><section class="detail-section"><h3>Tarefas · ${tasks.length} cadastradas · ${tasks.filter((t) => t.status === "done").length} concluídas</h3>${
        tasks
          .slice(0, 8)
          .map(
            (t) =>
              `<div class="material-row"><button class="text-action" type="button" data-action="task-detail" data-id="${e(t.id)}">${e(t.title)}</button>${statusBadge(t.status)}</div>`
          )
          .join("") || '<p class="muted">Nenhuma tarefa cadastrada.</p>'
      }</section>${p.active && state?.role === "manager" ? `<div class="dialog-actions">${button("Redefinir Senha", "employee-reset-password", id, "button", "lock")}${button("Escala de Trabalho", "employee-schedule-manage", id, "button-primary", "calendar")}${button("Permissões", "employee-permissions", id, "button-dark", "shield")}${button("Desativar funcionário", "deactivate-confirm", id, "button-danger")}</div>` : ""}`;
    },
    newEmployee() {
      return `<form data-form="employee"><div class="dialog-fields"><div class="full-width">${input("employee-name", "name", "Nome completo", "text", "", 'autocomplete="name" maxlength="100" required')}</div>${input("employee-email", "email", "E-mail", "email", "", 'autocomplete="email" maxlength="254" required')}${input("employee-phone", "phone", "Telefone", "tel", "", 'data-phone-mask="br" maxlength="15" inputmode="numeric" placeholder="(11) 99999-9999" required')}${suggest("employee-department", "department", "Setor", "", this.model.data.employees.map((p) => p.department), 'maxlength="100" required')}${suggest("employee-job", "job", "Cargo", "", this.model.data.employees.map((p) => p.job), 'maxlength="100" required')}<div class="full-width"><label for="employee-password">Senha provisória</label><div class="password-controls"><input class="form-control" id="employee-password" name="password" type="password" autocomplete="new-password" required minlength="8"><button type="button" class="button" data-action="toggle-employee-password" aria-controls="employee-password" aria-pressed="false">Mostrar senha</button><button type="button" class="button" data-action="generate-employee-password">Gerar outra senha</button></div><p class="form-helper">Use pelo menos 8 caracteres, com uma letra maiúscula e um caractere especial.</p></div><div class="full-width"><label for="employee-photo">Foto do perfil <span class="muted">(opcional)</span></label><input class="form-control" type="file" id="employee-photo" name="photoFile" accept="image/png,image/jpeg,image/webp"><p class="form-helper">PNG, JPG ou WebP, até 1 MB. Na ausência de foto, serão exibidas as iniciais.</p><div id="photo-preview" class="mt-3"></div></div></div>${actions("Cadastrar funcionário")}</form>`;
    }
  });
})();
