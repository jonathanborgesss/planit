(function () {
  "use strict";
  Object.assign(window.PlanIT.DashboardController.prototype, {
    clearList() {
      Object.assign(this.state, { query: "", status: "", employee: "", priority: "", page: 1, selected: new Set() });
    },
    allowedTask(id) {
      return (
        this.model.canUse(this.state.role, "tasks") && this.model.task(id) &&
        (this.state.role !== "employee" || this.model.task(id).employeeId === this.model.profile("employee").employeeId)
      );
    },
    openTask(id) {
      if (!this.allowedTask(id)) return this.view.toast("Esta tarefa não está disponível neste perfil.", true);
      const report = window.PlanIT.reportUI;
      const actions = report.taskButton(this.model, this.state, id);
      const costs = report.taskCosts(this.model, this.state, this.model.task(id));
      this.view.dialog(`Detalhes · ${id}`, this.dialogs.taskDetail(id, this.state) + costs +
        (actions ? '<div class="dialog-actions">' + actions + '</div>' : ""), true);
    }
  });
})();
