(function () {
  "use strict";
  const { offsetDate, isISODate } = window.PlanIT;
  const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");
  Object.assign(window.PlanIT.DashboardModel.prototype, {
    monthDays(anchor) {
      const first = anchor.slice(0, 7) + "-01";
      const weekday = (new Date(first + "T12:00:00").getDay() + 6) % 7;
      return Array.from({ length: 42 }, (_, i) => offsetDate(first, i - weekday));
    },
    saveEvent(data, id = "") {
      if (!data.title?.trim() || !isISODate(data.date) || (data.time && !isTime(data.time)))
        throw new Error("Informe o título, uma data e um horário válidos.");
      const existing = this.data.events.find((item) => item.id === id);
      if (id && !existing) throw new Error("Compromisso não encontrado.");
      const participantIds = [...new Set(data.participantIds ?? existing?.participantIds ?? [])];
      if (participantIds.some((employeeId) => !this.employee(employeeId)?.active && !existing?.participantIds?.includes(employeeId)))
        throw new Error("Selecione funcionários ativos como participantes.");
      const event = {
        id: id || this.id("AGE", this.data.events),
        title: data.title.trim(),
        date: data.date,
        time: data.time || "",
        type: ["meeting", "holiday", "notice"].includes(data.type) ? data.type : "notice",
        description: (data.description || "").trim(),
        participantIds
      };
      return this.saveLocal(() => {
        if (existing) Object.assign(existing, event);
        else this.data.events.push(event);
        this.log(`Agenda da empresa: ${event.title}.`, "calendar");
        return event;
      });
    },
    holidays(year) {
      const fixed = [
        ["01-01", "Confraternização Universal"],
        ["04-21", "Tiradentes"],
        ["05-01", "Dia do Trabalho"],
        ["09-07", "Independência do Brasil"],
        ["10-12", "Nossa Senhora Aparecida"],
        ["11-02", "Finados"],
        ["11-15", "Proclamação da República"],
        ["11-20", "Consciência Negra"],
        ["12-25", "Natal"]
      ];
      return fixed.map(([day, title]) => ({
        id: `HOL-${year}-${day}`,
        date: `${year}-${day}`,
        title,
        type: "holiday",
        national: true
      }));
    }
  });
})();
