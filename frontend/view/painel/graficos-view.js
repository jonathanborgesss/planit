(function () {
  "use strict";
  window.PlanIT.renderAnalytics = (model, state, weekly = "") => {
    const { e, icon, empty, chartFill } = window.PlanIT.dashboardUI;
    const data = model.analytics(state);
    let cursor = 0;
    const slices = data.distribution
      .filter((item) => item.count)
      .map((item) => {
        const start = cursor;
        const length = (item.count / data.total) * 100;
        cursor += length;
        return `<circle class="chart-${item.color}" cx="81" cy="81" r="71.5" pathLength="100" stroke-dasharray="${length} 100" stroke-dashoffset="${-start}" />`;
      })
      .join("");
    const description = data.distribution.map((item) => `${item.label}: ${item.count}`).join("; ");
    const period =
      { today: "Hoje", week: "Esta semana", month: "Este mês", all: "Todo o período" }[state.period] || "Hoje";
    return `<section class="analytics-section" aria-labelledby="analytics-title">
      <div class="analytics-heading"><div><h2 id="analytics-title">${icon("chart")}Tarefas e produtividade</h2><p>${e(period)} · tarefas previstas para este período</p></div><span class="analytics-total">${data.total} ${data.total === 1 ? "tarefa" : "tarefas"}</span></div>
      <div class="analytics-grid"><div class="analytics-column"><section class="panel distribution-panel" aria-labelledby="distribution-title"><div class="panel-title"><h3 id="distribution-title">Situação das tarefas</h3>${icon("tasks")}</div>
        <div class="distribution-content"><div class="task-donut" role="img" aria-label="${e(description)}"><svg class="task-donut-ring" viewBox="0 0 162 162" aria-hidden="true"><circle cx="81" cy="81" r="71.5" />${slices}</svg><span><strong>${data.total}</strong><small>no período</small></span></div>
        <ul class="distribution-legend">${data.distribution.map((item) => `<li><span class="chart-dot chart-${item.color}"></span><span>${item.label}</span><strong>${item.count}</strong></li>`).join("")}</ul></div>
        <p class="analytics-note">As pendentes incluem tarefas já aceitas. Uma tarefa pode ter materiais em falta em qualquer etapa.</p>
      </section>${weekly}</div><section class="panel productivity-panel" aria-labelledby="productivity-title"><div class="panel-title"><h3 id="productivity-title">${state.role === "manager" ? "Produtividade da equipe" : "Minha produtividade"}</h3>${icon("people")}</div>
        ${
          state.role === "manager"
            ? `<div class="analytics-controls"><div class="tab-list" role="group" aria-label="Agrupar produtividade">${[
                ["employee", "Funcionário", "people"],
                ["department", "Setor", "overview"]
              ]
                .map(
                  ([key, label, name]) =>
                    `<button type="button" data-action="analytics-group" data-id="${key}" class="${data.group === key ? "active" : ""}" aria-pressed="${data.group === key}">${icon(name)}${label}</button>`
                )
                .join(
                  ""
                )}</div><div><label class="visually-hidden" for="analytics-department">Filtrar produtividade por setor</label><select class="period-select" id="analytics-department"><option value="">Todos os setores</option>${data.departments.map((department) => `<option value="${e(department)}"${state.analyticsDepartment === department ? " selected" : ""}>${e(department)}</option>`).join("")}</select></div></div>`
            : ""
        }
        <p class="analytics-definition">Percentual de tarefas atribuídas que já foram concluídas.</p>
        <div class="productivity-list">${data.productivity.map((row) => `<div class="productivity-row"><div class="productivity-label"><span><strong>${e(row.name)}</strong>${data.group === "employee" ? `<small>${e(row.department)}</small>` : ""}</span><span class="productivity-count">${row.done}/${row.total}<small>${row.total ? "concluídas" : "sem tarefas"}</small></span><strong class="productivity-rate">${row.rate === null ? "—" : row.rate + "%"}</strong></div><div class="productivity-track" ${row.total ? `role="progressbar" aria-label="${e(row.name)}: ${row.done} de ${row.total} tarefas concluídas" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${row.rate}"` : 'aria-hidden="true"'}>${chartFill(row.rate || 0)}</div></div>`).join("") || empty("Sem tarefas para comparar", "Escolha outro período ou setor.", "chart")}</div>
      </section></div></section>`;
  };
})();
