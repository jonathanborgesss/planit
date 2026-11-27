(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  const { input, actions } = window.PlanIT.dialogUI;
  Object.assign(window.PlanIT.DashboardDialogs.prototype, {
    assignDevice(id) {
      const d = this.model.data.devices.find((d) => d.id === id);
      return `<p class="dialog-description">Vincule <strong>${e(this.model.deviceName(id))}</strong> ao funcionário que ficará com o dispositivo.</p><form data-form="device" data-id="${e(id)}"><label for="device-worker">Funcionário</label><select class="form-select" id="device-worker" name="employeeId"><option value="">Sem funcionário vinculado</option>${this.model
        .employees({ peopleStatus: "active" })
        .map((p) => `<option value="${e(p.id)}"${p.id === d.employeeId ? " selected" : ""}>${e(p.name)}</option>`)
        .join("")}</select>${actions("Salvar vínculo")}</form>`;
    }
  });
})();
