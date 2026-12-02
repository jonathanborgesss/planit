(function () {
  "use strict";
  const { taskStatuses: statuses, offsetDate, todayISO, isISODate } = window.PlanIT;
  const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");
  Object.assign(window.PlanIT.DashboardModel.prototype, {
    deviceName(id) {
      return String(id || "").replace(/^ESP-(\d+)$/, "Dispositivo $1");
    },
    connectionState(device) {
      return ["online", "offline", "connecting"].includes(device.connectionStatus)
        ? device.connectionStatus
        : device.online
          ? "online"
          : "offline";
    },
    devices(state = {}) {
      return this.data.devices
        .filter(
          (d) =>
            (!state.deviceEmployee ||
              (state.deviceEmployee === "unassigned" ? !d.employeeId : d.employeeId === state.deviceEmployee)) &&
            (!state.deviceConnection || this.connectionState(d) === state.deviceConnection)
        )
        .sort((a, b) => {
          const byName = (state.deviceSort || "id-asc").startsWith("employee");
          const first = byName ? this.employee(a.employeeId)?.name || "Sem vínculo" : a.id;
          const second = byName ? this.employee(b.employeeId)?.name || "Sem vínculo" : b.id;
          return (
            (state.deviceSort?.endsWith("desc") ? -1 : 1) *
            (first.localeCompare(second, "pt-BR", { numeric: true, sensitivity: "base" }) ||
              a.id.localeCompare(b.id, "pt-BR", { numeric: true }))
          );
        });
    },
    async assignDevice(id, employeeId) {
      const device = this.data.devices.find((d) => d.id === id);
      if (!device || (employeeId && !this.employee(employeeId)?.active))
        throw new Error("Selecione um funcionário ativo.");
      if (employeeId && this.data.devices.some((d) => d.id !== id && d.employeeId === employeeId))
        throw new Error("Este funcionário já possui um dispositivo vinculado.");

      const emp = employeeId ? this.employee(employeeId) : null;
      const idFunc = emp ? (emp.idFuncionario || (emp.id && String(emp.id).startsWith("FUN") ? parseInt(String(emp.id).replace("FUN", ""), 10) : null)) : null;

      if (window.PlanIT.API) {
        try {
          const idDisp = device.idDispositivo || 1;
          if (idFunc) {
            await window.PlanIT.API.post(`/dispositivos/${idDisp}/vincular/${idFunc}`);
          } else {
            await window.PlanIT.API.post(`/dispositivos/${idDisp}/desvincular`);
          }
        } catch (e) {
          console.warn("Falha ao atualizar vinculo de dispositivo no backend:", e);
        }
      }

      device.employeeId = employeeId;
      device.idFuncionario = idFunc;
      device.idFuncionarioVinculado = idFunc;
      device.employeeName = emp ? emp.name : null;
      this.log(`Vínculo de ${this.deviceName(id)} atualizado.`, "device");
      this.save();
    }
  });
})();
