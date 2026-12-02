(function () {
  "use strict";
  const { e, icon, button, datetime, empty, badge } = window.PlanIT.dashboardUI;

  const roleLabel = (role) =>
    ({
      manager: "Gestor",
      employee: "Funcionário",
      visitor: "Visitante",
      system: "Sistema",
      unknown: "Não identificado"
    })[role] || role;

  const operationBadge = (op) => {
    switch (String(op || "").toUpperCase()) {
      case "INSERT":
        return badge("Criação (INSERT)", "green");
      case "UPDATE":
        return badge("Alteração (UPDATE)", "blue");
      case "DELETE":
        return badge("Exclusão (DELETE)", "red");
      case "LOGIN":
        return badge("Login", "green");
      case "LOGOUT":
        return badge("Logout", "neutral");
      case "FAILED_LOGIN":
        return badge("Falha Login", "red");
      case "USB_CONNECT":
        return badge("USB Conectado", "green");
      case "USB_DISCONNECT":
        return badge("USB Desconectado", "neutral");
      case "TASK_SEND_USB":
        return badge("Envio USB", "orange");
      case "TASK_ACK":
        return badge("ACK Recebido", "green");
      case "TASK_START":
        return badge("Início Tarefa", "green");
      case "TASK_PAUSE":
        return badge("Pausa Tarefa", "orange");
      case "TASK_DEFER":
        return badge("Adiamento (+10m)", "purple");
      case "TASK_COMPLETE":
        return badge("Conclusão Tarefa", "green");
      default:
        return badge(op || "Evento", "neutral");
    }
  };

  window.PlanIT.DashboardView.prototype.audit = function (state) {
    const all = this.model.data.audit || [];

    const actors = [...new Set(all.map((row) => row.actor?.id || row.actor?.name || "SISTEMA"))]
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, "pt-BR"));

    const operations = [...new Set(all.map((row) => row.operation).filter(Boolean))].sort();
    const entities = [...new Set(all.map((row) => row.entity).filter(Boolean))].sort();

    const records = this.model.auditRecords(state);

    const pageSize = 20;
    const pages = Math.max(1, Math.ceil(records.length / pageSize));
    const page = Math.min(Math.max(1, state.auditPage || 1), pages);

    return `
      <section class="inline-filters audit-filters" aria-label="Filtrar auditoria">
        <div>
          <label for="audit-actor">Usuário</label>
          <select id="audit-actor" class="form-select">
            <option value="">Todos os usuários</option>
            ${actors.map((actor) => `<option value="${e(actor)}"${state.auditActor === actor ? " selected" : ""}>${e(actor)}</option>`).join("")}
          </select>
        </div>

        <div>
          <label for="audit-operation">Operação</label>
          <select id="audit-operation" class="form-select">
            <option value="">Todas as operações</option>
            ${operations.map((op) => `<option value="${e(op)}"${state.auditOperation === op ? " selected" : ""}>${e(op)}</option>`).join("")}
          </select>
        </div>

        <div>
          <label for="audit-entity">Entidade</label>
          <select id="audit-entity" class="form-select">
            <option value="">Todas as entidades</option>
            ${entities.map((ent) => `<option value="${e(ent)}"${state.auditEntity === ent ? " selected" : ""}>${e(ent)}</option>`).join("")}
          </select>
        </div>

        <div>
          <label for="audit-date">Data</label>
          <input type="date" id="audit-date" class="form-control" value="${e(state.auditDate || "")}">
        </div>

        ${button("Limpar filtros", "clear-audit-filters", "", "", "close")}
      </section>

      <section class="panel table-panel audit-table">
        <div class="panel-title">
          <div>
            <h2>Histórico de Auditoria do Sistema</h2>
            <p>${records.length} registros de auditoria persistidos no banco de dados</p>
          </div>
          <div class="table-tools">
            <div class="search-field">
              ${icon("search")}
              <input id="audit-search" type="search" aria-label="Buscar auditoria" placeholder="Buscar por ação, usuário, detalhes…" value="${e(state.auditQuery || "")}">
            </div>
            ${button("Gerar relatório", "open-report", "", "", "download")}
          </div>
        </div>

        <div class="table-scroll">
          <table class="workspace-table">
            <thead>
              <tr>
                <th>Data e hora</th>
                <th>Usuário Responsável</th>
                <th>Operação</th>
                <th>Entidade</th>
                <th>Descrição / Ação</th>
                <th>Detalhes</th>
              </tr>
            </thead>
            <tbody>
              ${
                records.length > 0
                  ? records
                      .slice((page - 1) * pageSize, page * pageSize)
                      .map(
                        (row) => `
                        <tr>
                          <td style="white-space:nowrap;">${e(datetime(row.at))}</td>
                          <td><strong>${e(row.actor?.name || row.actor?.id || "SISTEMA")}</strong></td>
                          <td>${operationBadge(row.operation)}</td>
                          <td>${e(row.entity || row.area || "Sistema")}</td>
                          <td>${e(row.action)}</td>
                          <td>${button("Ver auditoria", "audit-detail", row.id, "", "arrow")}</td>
                        </tr>
                      `
                      )
                      .join("")
                  : `<tr><td colspan="6">${empty("Nenhum registro de auditoria encontrado", "Altere os filtros para consultar outros registros.", "clock")}</td></tr>`
              }
            </tbody>
          </table>
        </div>

        <div class="table-footer">
          <span>Página ${page} de ${pages}</span>
          <div>
            <button class="button" type="button" data-action="audit-prev"${page === 1 ? " disabled" : ""}>${icon("back")}Anterior</button>
            <button class="button" type="button" data-action="audit-next"${page === pages ? " disabled" : ""}>Próxima${icon("arrow")}</button>
          </div>
        </div>
      </section>

      <p class="form-helper">Auditoria integral: Operações de INSERT, UPDATE e DELETE capturadas por Triggers no SQL Server com contexto do usuário; conexões USB, login e logout registrados pelo backend.</p>
    `;
  };

  window.PlanIT.renderAuditDetail = function (row, model) {
    const formatJSON = (val) => {
      if (val == null || val === "") return null;
      try {
        const obj = typeof val === "string" ? JSON.parse(val) : val;
        return `<pre class="audit-snapshot" tabindex="0">${e(JSON.stringify(obj, null, 2))}</pre>`;
      } catch {
        return `<pre class="audit-snapshot" tabindex="0">${e(String(val))}</pre>`;
      }
    };

    const prevJson = formatJSON(row.previousValues ?? row.changes?.[0]?.before);
    const nextJson = formatJSON(row.newValues ?? row.changes?.[0]?.after);

    return `
      <div class="d-flex align-items-center justify-content-between gap-3 mb-3">
        ${operationBadge(row.operation)}
        <span class="muted">${e(datetime(row.at))}</span>
      </div>
      <h3 class="detail-title mb-2">${e(row.action)}</h3>
      <p class="dialog-description">${e(row.details || row.action || "Sem detalhes adicionais registrados.")}</p>
      
      <dl class="detail-grid mb-3">
        <div>
          <dt>Usuário / Ator</dt>
          <dd><strong>${e(row.actor?.name || row.actor?.id || "SISTEMA")}</strong></dd>
        </div>
        <div>
          <dt>Área / Módulo</dt>
          <dd>${e(row.area || "Geral")}</dd>
        </div>
        <div>
          <dt>Entidade Afetada</dt>
          <dd>${e(row.entity || "Não informada")}</dd>
        </div>
        <div>
          <dt>Identificador do Log</dt>
          <dd>${e(row.id)}</dd>
        </div>
      </dl>

      ${prevJson || nextJson ? `
        <div class="detail-section">
          <h4>Dados Capturados (Snapshot)</h4>
          <div class="audit-snapshots">
            ${prevJson ? `<div><strong>Valores Anteriores:</strong>${prevJson}</div>` : ''}
            ${nextJson ? `<div><strong>Valores Posteriores:</strong>${nextJson}</div>` : ''}
          </div>
        </div>
      ` : ''}
    `;
  };
})();
