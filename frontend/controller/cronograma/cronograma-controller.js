(function () {
  "use strict";
  const { dashboardRoutes, offsetDate } = window.PlanIT;
  const { e, button } = window.PlanIT.dashboardUI;
  Object.assign(window.PlanIT.DashboardController.prototype, {
    moveMonth(delta) {
      const [year, month] = this.state.calendarMonth.split("-").map(Number);
      const d = new Date(year, month - 1 + delta, 1, 12);
      this.state.calendarMonth =
        this.state.calendarAnchor = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
      this.render();
    }
  });
})();
