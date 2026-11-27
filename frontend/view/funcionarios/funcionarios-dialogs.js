(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  const { input, actions, suggest } = window.PlanIT.dialogUI;
  const { employeePermissions } = window.PlanIT;
  Object.assign(window.PlanIT.DashboardDialogs.prototype, {
    employeePermissions(id) {
      const person = this.model.employee(id);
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
    employeeDetail(id, state) {
      const p = this.model.employee(id);
      const tasks = this.model.data.tasks.filter((t) => t.employeeId === id);
      const device = this.model.data.devices.find((d) => d.employeeId === id) || (p.active ? this.model.data.devices[0] : null);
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
      }</section>${p.active && state?.role === "manager" ? `<div class="dialog-actions">${button("Redefinir Senha", "employee-reset-password", id, "button", "lock")}${button("Permissões", "employee-permissions", id, "button-dark", "shield")}${button("Desativar funcionário", "deactivate-confirm", id, "button-danger")}</div>` : ""}`;
    },
    newEmployee() {
      return `<form data-form="employee"><div class="dialog-fields"><div class="full-width">${input("employee-name", "name", "Nome completo", "text", "", 'autocomplete="name" maxlength="100" required')}</div>${input("employee-email", "email", "E-mail", "email", "", 'autocomplete="email" maxlength="254" required')}${input("employee-phone", "phone", "Telefone", "tel", "", 'data-phone-mask="br" maxlength="15" inputmode="numeric" placeholder="(11) 99999-9999" required')}${suggest("employee-department", "department", "Setor", "", this.model.data.employees.map((p) => p.department), 'maxlength="100" required')}${suggest("employee-job", "job", "Cargo", "", this.model.data.employees.map((p) => p.job), 'maxlength="100" required')}<div class="full-width"><label for="employee-password">Senha provisória</label><div class="password-controls"><input class="form-control" id="employee-password" name="password" type="password" autocomplete="new-password" required minlength="8"><button type="button" class="button" data-action="toggle-employee-password" aria-controls="employee-password" aria-pressed="false">Mostrar senha</button><button type="button" class="button" data-action="generate-employee-password">Gerar outra senha</button></div><p class="form-helper">Use pelo menos 8 caracteres, com uma letra maiúscula e um caractere especial.</p></div><div class="full-width"><label for="employee-photo">Foto do perfil <span class="muted">(opcional)</span></label><input class="form-control" type="file" id="employee-photo" name="photoFile" accept="image/png,image/jpeg,image/webp"><p class="form-helper">PNG, JPG ou WebP, até 1 MB. Na ausência de foto, serão exibidas as iniciais.</p><div id="photo-preview" class="mt-3"></div></div></div>${actions("Cadastrar funcionário")}</form>`;
    }
  });
})();
