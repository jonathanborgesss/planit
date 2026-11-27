(function () {
  "use strict";
  const sampleNotifications = new Set(["EV-001", "EV-002", "EV-003"]);
  Object.assign(window.PlanIT.DashboardModel.prototype, {
    activityFor(role) {
      const records = this.data.activity.filter((activity) => !sampleNotifications.has(activity.id));
      if (role !== "employee") return records;
      const employee = this.previewEmployee();
      if (!employee?.active) return [];
      const tasksVisible = this.canUse(role, "tasks");
      const calendarVisible = this.canUse(role, "calendar");
      const materialsVisible = this.canUse(role, "materials") || this.canUse(role, "requests");
      const names = this.tasks({ role, period: "all" }).map((t) => t.title.toLowerCase());
      const requests = materialsVisible ? this.requests(role).map((r) => r.id) : [];
      const firstName = employee.name.split(" ")[0].toLowerCase();
      return records.filter((activity) => {
        if (activity.type === "calendar") return calendarVisible;
        if ((activity.type === "task" && !tasksVisible) || (activity.type === "material" && !materialsVisible)) return false;
        const text = activity.text.toLowerCase();
        return text.includes(firstName) || names.some((name) => text.includes(name)) || requests.some((id) => activity.text.includes(id));
      });
    },
    markNotificationRead(id, role) {
      const activity = this.activityFor(role).find((a) => a.id === id);
      if (!activity) throw new Error("Notificação não disponível neste perfil.");
      activity.read = true;
      this.pendingAction = "Notificação marcada como lida";
      this.save();
    }
  });
})();
