(function () {
  "use strict";
  const { e, avatar, requestBadge, button, empty } = window.PlanIT.dashboardUI;
  Object.assign(window.PlanIT.DashboardView.prototype, {
    requests(state) {
      const requests = this.model.requests(state.role);
      const pending = requests.filter((request) => this.model.requestStatus(request) !== "received").length;
      const create = state.role === "employee" && this.model.canUse(state.role, "requestCreate");
      const rows = requests.map((request) => `<tr>
        <td><button type="button" class="task-name" data-action="request-detail" data-id="${e(request.id)}">${e(request.id)}</button>
          <span class="task-subline">${e(this.model.task(request.taskId)?.title)}</span></td>
        <td><span class="person-cell">${avatar(this.model.employee(request.employeeId))}${e(this.model.employee(request.employeeId)?.name)}</span></td>
        <td>${e(this.model.material(request.items[0]?.materialId)?.name || request.items[0]?.materialId)}
          ${request.items.length > 1 ? `<span class="task-subline">+ ${request.items.length - 1}</span>` : ""}</td>
        <td>${requestBadge(this.model.requestStatus(request))}</td>
        <td>${button("Ver pedido", "request-detail", request.id, "", "arrow")}</td>
      </tr>`).join("");
      return `<section class="panel table-panel" aria-label="Solicitações de materiais">
        <div class="panel-title"><div><h2>Pedidos de materiais</h2><p>${pending} ${pending === 1 ? "pedido em aberto" : "pedidos em aberto"} · Registros deste navegador</p></div>
          ${create ? button("Nova solicitação", "new-request", "", "button-dark", "plus") : ""}</div>
        <div class="table-scroll"><table class="workspace-table">
          <thead><tr><th scope="col">Solicitação</th><th scope="col">Funcionário</th><th scope="col">Materiais</th><th scope="col">Situação</th><th scope="col">Ação</th></tr></thead>
          <tbody>${rows || `<tr><td colspan="5">${empty("Nenhuma solicitação", "Os pedidos de materiais aparecerão aqui.", "requests")}</td></tr>`}</tbody>
        </table></div></section>`;
    }
  });
})();
