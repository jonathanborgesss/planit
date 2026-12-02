(function () {
  "use strict";
  const { e, icon, avatar, requestBadge, badge, button, empty } = window.PlanIT.dashboardUI;
  Object.assign(window.PlanIT.DashboardView.prototype, {
    requests(state) {
      const isGeneral = state.requestTab === "general";
      const tabs = `
        <div class="tab-list material-tabs" role="group" aria-label="Tipos de solicitações" style="margin-bottom:1rem;">
          <button type="button" data-action="requests-tab" data-id="materials" class="${!isGeneral ? "active" : ""}" aria-pressed="${!isGeneral}">${icon("materials")}Pedidos de materiais</button>
          <button type="button" data-action="requests-tab" data-id="general" class="${isGeneral ? "active" : ""}" aria-pressed="${isGeneral}">${icon("requests")}Solicitações gerais</button>
        </div>
      `;

      if (isGeneral) {
        const generalList = this.model.data.generalRequests || [];
        const rowsGen = generalList.map((g) => {
          const statusClass = {
            "Aberta": "yellow",
            "Em andamento": "blue",
            "Concluída": "green",
            "Cancelada": "neutral"
          }[g.status] || "neutral";

          return `<tr>
            <td>
              <button type="button" class="task-name" data-action="view-general-request" data-id="${g.idSolicitacaoGeral}">${e(g.assunto)}</button>
              <span class="task-subline">Protocolo #${g.idSolicitacaoGeral}</span>
            </td>
            <td><span class="person-cell">${avatar(this.model.employee(g.idSolicitante))}${e(g.nomeSolicitante || "Solicitante")}</span></td>
            <td>${e(g.dataAbertura ? g.dataAbertura.slice(0, 10) : "—")}</td>
            <td><span class="badge-status ${statusClass}">${e(g.status)}</span></td>
            <td><button type="button" class="button button-sm" data-action="view-general-request" data-id="${g.idSolicitacaoGeral}">${icon("arrow")} Ver conversa</button></td>
          </tr>`;
        }).join("");

        return tabs + `
          <section class="panel table-panel" aria-label="Solicitações gerais">
            <div class="panel-title">
              <div>
                <h2>Solicitações Gerais e Chamados</h2>
                <p>${generalList.length} chamados registrados</p>
              </div>
              <button type="button" class="button button-dark" data-action="new-general-request">${icon("plus")} Nova Solicitação Geral</button>
            </div>
            <div class="table-scroll"><table class="workspace-table">
              <thead><tr><th scope="col">Assunto</th><th scope="col">Solicitante</th><th scope="col">Aberto em</th><th scope="col">Situação</th><th scope="col">Ação</th></tr></thead>
              <tbody>${rowsGen || `<tr><td colspan="5">${empty("Nenhuma solicitação geral", "Abra um novo chamado ou dúvida clicando no botão acima.", "requests")}</td></tr>`}</tbody>
            </table></div>
          </section>
        `;
      }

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
      return tabs + `<section class="panel table-panel" aria-label="Solicitações de materiais">
        <div class="panel-title"><div><h2>Pedidos de materiais</h2><p>${pending} ${pending === 1 ? "pedido em aberto" : "pedidos em aberto"}</p></div>
          ${create ? button("Nova solicitação", "new-request", "", "button-dark", "plus") : ""}</div>
        <div class="table-scroll"><table class="workspace-table">
          <thead><tr><th scope="col">Solicitação</th><th scope="col">Funcionário</th><th scope="col">Materiais</th><th scope="col">Situação</th><th scope="col">Ação</th></tr></thead>
          <tbody>${rows || `<tr><td colspan="5">${empty("Nenhuma solicitação", "Os pedidos de materiais aparecerão aqui.", "requests")}</td></tr>`}</tbody>
        </table></div></section>`;
    }
  });
})();
