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
    }
  });
})();
