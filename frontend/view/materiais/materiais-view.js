(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty, chartFill } =
    window.PlanIT.dashboardUI;
  Object.assign(window.PlanIT.DashboardView.prototype, {
    materials(state) {
      const own = state.role === "employee" && state.materialTab !== "catalog";
      const tabs =
        state.role === "employee"
          ? `<div class="tab-list material-tabs" role="group" aria-label="Origem dos materiais"><button type="button" data-action="material-tab" data-id="own" class="${own ? "active" : ""}" aria-pressed="${own}">${icon("people")}Meus materiais</button><button type="button" data-action="material-tab" data-id="catalog" class="${!own ? "active" : ""}" aria-pressed="${!own}">${icon("materials")}Estoque da empresa</button></div>`
          : "";
      if (own) {
        const receipts = this.model
          .requests("employee")
          .flatMap((r) => r.items.filter((i) => i.received > 0).map((i) => ({ ...i, request: r })));
        return (
          tabs +
          `<section class="panel"><div class="panel-title"><div><h2>${icon("materials")}Meus recebimentos</h2><p>Saldo dos materiais recebidos, descontando o uso registrado.</p></div></div>${receipts.map((i) => `<div class="personal-material"><span class="shortcut-symbol">${icon("materials")}</span><div><strong>${e(this.model.material(i.materialId)?.name)}</strong><p>${e(this.model.task(i.request.taskId)?.title)}</p><small>${e(i.request.id)} · ${e(date(i.request.date))}</small></div><strong class="material-quantity">${i.received - (i.consumed || 0)}<small>${e(this.model.material(i.materialId)?.unit)}</small></strong><div class="personal-material-actions">${this.model.canUse(state.role, "materialConsume") && i.received > (i.consumed || 0) ? `<button type="button" class="button" data-action="consume-material" data-id="${e(i.request.id)}" data-material="${e(i.materialId)}">${icon("materials")}Registrar uso</button>` : ""}${this.model.canUse(state.role, "requests") ? button("Ver pedido", "request-detail", i.request.id, "", "arrow") : ""}</div></div>`).join("") || empty("Você ainda não confirmou recebimentos", "Solicite os itens faltantes dentro da tarefa e confirme quando receber.", "materials")}</section>`
        );
      }
      const materials = this.model.data.materials.filter(
        (m) =>
          !state.query ||
          `${m.name} ${m.id}`.toLocaleLowerCase("pt-BR").includes(state.query.toLocaleLowerCase("pt-BR"))
      );
      return (
        tabs +
        `<div class="toolbar"><span class="muted">${icon("materials")}Estoque da empresa · ${materials.length} materiais</span><div class="search-field">${icon("search")}<input type="search" id="directory-search" aria-label="Buscar material" placeholder="Buscar material…" value="${e(state.query)}"></div></div><section class="panel table-panel"><div class="table-scroll"><table class="workspace-table"><thead><tr><th scope="col">Material</th><th scope="col">Disponível na empresa</th><th scope="col">Saldo mínimo</th><th scope="col">Localização</th><th scope="col">Situação</th>${state.role === "manager" ? '<th scope="col">Ação</th>' : ""}</tr></thead><tbody>${materials.map((m) => `<tr><td><strong class="task-name">${e(m.name)}</strong><span class="task-subline">${e(m.id)}</span></td><td><strong class="${m.stock < m.minimum ? "low-stock" : ""}">${m.stock} ${e(m.unit)}</strong><div class="stock-meter ${m.stock < m.minimum ? "low" : ""}">${chartFill(Math.min(100, (m.stock / Math.max(1, m.minimum * 3)) * 100))}</div></td><td>${m.minimum} ${e(m.unit)}</td><td>${e(window.PlanIT.materialLocation.format(window.PlanIT.materialLocation.split(m.location)) || "Não informado")}</td><td>${m.stock < m.minimum ? badge("Saldo baixo", "orange") : badge("Disponível", "green")}</td>${state.role === "manager" ? `<td>${button("Editar", "edit-material", m.id, "", "edit")}</td>` : ""}</tr>`).join("") || `<tr><td colspan="6">${empty("Nenhum material encontrado", "Tente outra busca.", "materials")}</td></tr>`}</tbody></table></div></section>${state.role === "employee" ? '<p class="form-helper">Este saldo pertence à empresa. Seus recebimentos estão na aba “Meus materiais”.</p>' : ""}`
      );
    }
  });
})();
