(function () {
  "use strict";
  const { taskStatuses: statuses, offsetDate, todayISO, isISODate } = window.PlanIT;
  const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");
  Object.assign(window.PlanIT.DashboardModel.prototype, {
    statistics(state) {
      const tasks = this.tasks({
        role: state.role,
        period: state.period,
        dateStart: state.dateStart,
        dateEnd: state.dateEnd
      });
      return {
        total: tasks.length,
        doing: tasks.filter((t) => t.status === "doing").length,
        done: tasks.filter((t) => t.status === "done").length,
        pending: tasks.filter((t) => t.status === "pending" || t.status === "accepted").length,
        blocked: tasks.filter((t) => this.blocked(t.id)).length,
        completion: tasks.length
          ? Math.round((tasks.filter((t) => t.status === "done").length / tasks.length) * 100)
          : 0
      };
    },
    analytics(state) {
      const tasks = this.tasks({
        role: state.role,
        period: state.period,
        dateStart: state.dateStart,
        dateEnd: state.dateEnd
      });
      const groups = [
        ["doing", "Em andamento", "orange", ["doing"]],
        ["pending", "Pendentes", "yellow", ["pending", "accepted"]],
        ["done", "Concluídas", "green", ["done"]],
        ["paused", "Pausadas", "blue", ["paused"]],
        ["deferred", "Adiadas", "purple", ["deferred"]],
        ["refused", "Recusadas", "red", ["refused"]]
      ];
      const distribution = groups.map(([key, label, color, statuses]) => ({
        key,
        label,
        color,
        count: tasks.filter((task) => statuses.includes(task.status)).length
      }));
      const people = this.data.employees.filter(
        (person) =>
          (state.role !== "employee" || person.id === this.profile("employee").employeeId) &&
          (person.active || tasks.some((task) => task.employeeId === person.id))
      );
      const departments = [
        ...new Set([
          ...people.map((person) => person.department),
          ...tasks.map((task) => this.employee(task.employeeId)?.department || "Sem setor")
        ])
      ].sort((a, b) => a.localeCompare(b, "pt-BR"));
      const filtered = tasks.filter(
        (task) => !state.analyticsDepartment || this.employee(task.employeeId)?.department === state.analyticsDepartment
      );
      const bySector = state.analyticsGroup === "department" && state.role === "manager";
      const buckets = new Map();
      for (const person of people.filter(
        (person) => !state.analyticsDepartment || person.department === state.analyticsDepartment
      )) {
        const key = bySector ? person.department : person.id;
        if (!buckets.has(key))
          buckets.set(key, {
            key,
            name: bySector ? key : person.name,
            department: person.department,
            total: 0,
            done: 0
          });
      }
      for (const task of filtered) {
        const person = this.employee(task.employeeId);
        const key = bySector ? person?.department || "Sem setor" : task.employeeId;
        if (!buckets.has(key))
          buckets.set(key, {
            key,
            name: bySector ? key : person?.name || "Sem funcionário",
            department: person?.department || "Sem setor",
            total: 0,
            done: 0
          });
        const row = buckets.get(key);
        row.total++;
        if (task.status === "done") row.done++;
      }
      const productivity = [...buckets.values()]
        .map((row) => ({ ...row, rate: row.total ? Math.round((row.done / row.total) * 100) : null }))
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
      return {
        total: tasks.length,
        done: tasks.filter((t) => t.status === "done").length,
        distribution,
        departments,
        productivity,
        group: bySector ? "department" : "employee"
      };
    }
  });
})();
