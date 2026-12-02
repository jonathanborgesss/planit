(function () {
  "use strict";
  const { dashboardRoutes, offsetDate } = window.PlanIT;
  const { e, button } = window.PlanIT.dashboardUI;
  Object.assign(window.PlanIT.DashboardController.prototype, {
    openRequest(id) {
      if (!this.model.canUse(this.state.role, "requests"))
        return this.view.toast("Seu perfil não tem acesso às solicitações.", true);
      const r = this.model.requests(this.state.role).find((r) => r.id === id);
      if (!r) return this.view.toast("Solicitação não disponível neste perfil.", true);
      this.view.dialog(`Solicitação · ${id}`, this.dialogs.requestDetail(id, this.state), true);
    }
  });
})();
