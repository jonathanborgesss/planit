(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty, chartFill } =
    window.PlanIT.dashboardUI;
  Object.assign(window.PlanIT.DashboardView.prototype, {
    materials(state) {
      const own = state.role === "employee" && state.materialTab !== "catalog";
      const canSeeCatalog = state.role === "manager" || this.model.canUse(state.role, "materialsCatalog");

      const tabs =
        state.role === "employee"
          ? `<div class="tab-list material-tabs" role="group" aria-label="Origem dos materiais">
              <button type="button" data-action="material-tab" data-id="own" class="${own ? "active" : ""}" aria-pressed="${own}">${icon("tasks")}Materiais para tarefas</button>
              ${canSeeCatalog ? `<button type="button" data-action="material-tab" data-id="catalog" class="${!own ? "active" : ""}" aria-pressed="${!own}">${icon("materials")}Estoque da empresa</button>` : ""}
            </div>`
          : "";

      if (own) {
        const empId = this.model.previewEmployee()?.id;
        const myTasks = this.model.data.tasks.filter((t) => t.employeeId === empId && !["done", "refused", "cancelled"].includes(t.status));

        return (
          tabs +
          `<section class="panel">
            <div class="panel-title">
              <div>
                <h2>${icon("materials")}Materiais para tarefas</h2>
                <p>Disponibilidade de materiais em estoque para as suas atividades pendentes.</p>
              </div>
            </div>
            ${myTasks.length ? myTasks.map((t) => {
              const mats = this.model.taskMaterials(t);
              return `
                <div class="personal-material" style="display:block; padding:1.25rem; border-bottom:1px solid var(--color-border,#eee);">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div>
                      <strong style="font-size:1.05rem;">${e(t.title)}</strong> <span class="muted">(${e(t.id)})</span>
                      <div style="font-size:0.85rem; color:#666; margin-top:2px;">Programação: ${e(date(t.date))} às ${e(t.time)}${t.endTime ? "–" + e(t.endTime) : ""}</div>
                    </div>
                    <div>${statusBadge(t.status)}</div>
                  </div>
                  <div style="margin-top:0.75rem;">
                    ${mats.length ? `
                      <table style="width:100%; font-size:0.9rem; border-collapse:collapse;">
                        <thead>
                          <tr style="border-bottom:1px solid #ddd; text-align:left; color:#777;">
                            <th style="padding:4px 0;">Material</th>
                            <th>Necessário</th>
                            <th>Disponível na Empresa</th>
                            <th>Situação</th>
                            <th>Ação</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${mats.map((m) => {
                            const needed = m.quantity || 1;
                            const available = m.stock != null ? m.stock : 0;
                            const ok = available >= needed;
                            return `
                              <tr style="border-bottom:1px solid #f0f0f0;">
                                <td style="padding:6px 0;"><strong>${e(m.name || m.id)}</strong></td>
                                <td>${needed} ${e(m.unit || "")}</td>
                                <td>${available} ${e(m.unit || "")}</td>
                                <td>${ok ? badge("Disponível", "green") : badge(`Faltando ${needed - available}`, "red")}</td>
                                <td>
                                  ${!ok && this.model.canUse(state.role, "requestCreate") ? `
                                    <button type="button" class="button button-sm" data-action="new-request" data-id="${e(t.id)}">${icon("materials")} Solicitar</button>
                                  ` : "—"}
                                </td>
                              </tr>
                            `;
                          }).join("")}
                        </tbody>
                      </table>
                    ` : '<p class="muted" style="margin:0.5rem 0 0 0; font-size:0.85rem;">Esta tarefa não requer materiais adicionais cadastrados.</p>'}
                  </div>
                </div>
              `;
            }).join("") : empty("Nenhuma tarefa aberta com você", "Você não possui tarefas em aberto no momento.", "materials")}
          </section>`
        );
      }

      if (!canSeeCatalog) {
        return (
          tabs +
          `<section class="panel">
            <div class="empty-state">${icon("shield")}<h3>Acesso restrito</h3><p>Seu perfil não possui permissão para visualizar o estoque geral da empresa.</p></div>
          </section>`
        );
      }

      const materials = this.model.data.materials.filter(
        (m) =>
          !state.query ||
          `${m.name} ${m.id}`.toLocaleLowerCase("pt-BR").includes(state.query.toLocaleLowerCase("pt-BR"))
      );

      const managerActions = state.role === "manager"
        ? `<div style="display:flex; gap:0.5rem;">
            <button type="button" class="button button-dark" data-action="new-remessa">${icon("plus")}Lançar Remessa NF-e</button>
            <button type="button" class="button" data-action="view-remessas">${icon("requests")}Ver Remessas</button>
            </div>`
        : "";

      return (
        tabs +
        `<div class="toolbar" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
          <div style="display:flex; align-items:center; gap:1rem;">
            <span class="muted">${icon("materials")}Estoque da empresa · ${materials.length} materiais</span>
            <div class="search-field">${icon("search")}<input type="search" id="directory-search" aria-label="Buscar material" placeholder="Buscar material…" value="${e(state.query)}"></div>
          </div>
          ${managerActions}
        </div>
        <section class="panel table-panel"><div class="table-scroll"><table class="workspace-table"><thead><tr><th scope="col">Material</th><th scope="col">Disponível na empresa</th><th scope="col">Saldo mínimo</th><th scope="col">Localização</th><th scope="col">Situação</th>${state.role === "manager" ? '<th scope="col">Ação</th>' : ""}</tr></thead><tbody>${materials.map((m) => `<tr><td><strong class="task-name">${e(m.name)}</strong><span class="task-subline">${e(m.id)}</span></td><td><strong class="${m.stock < m.minimum ? "low-stock" : ""}">${m.stock} ${e(m.unit)}</strong><div class="stock-meter ${m.stock < m.minimum ? "low" : ""}">${chartFill(Math.min(100, (m.stock / Math.max(1, m.minimum * 3)) * 100))}</div></td><td>${m.minimum} ${e(m.unit)}</td><td>${e(window.PlanIT.materialLocation.format(window.PlanIT.materialLocation.split(m.location)) || "Não informado")}</td><td>${m.stock < m.minimum ? badge("Saldo baixo", "orange") : badge("Disponível", "green")}</td>${state.role === "manager" ? `<td>${button("Editar", "edit-material", m.id, "", "edit")}</td>` : ""}</tr>`).join("") || `<tr><td colspan="6">${empty("Nenhum material encontrado", "Tente outra busca.", "materials")}</td></tr>`}</tbody></table></div></section>${state.role === "employee" ? '<p class="form-helper">Este saldo pertence à empresa. Suas tarefas estão na aba “Materiais para tarefas”.</p>' : ""}`
      );
    }
  });
})();
