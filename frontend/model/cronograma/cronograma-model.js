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
    async saveEvent(data, id = "") {
      if (!data.title?.trim() || !isISODate(data.date) || (data.time && !isTime(data.time)))
        throw new Error("Informe o título, uma data e um horário válidos.");
      const existing = this.data.events.find((item) => item.id === id);
      if (id && !existing) throw new Error("Compromisso não encontrado.");
      const participantIds = [...new Set(data.participantIds ?? existing?.participantIds ?? [])];
      if (participantIds.some((employeeId) => !this.employee(employeeId)?.active && !existing?.participantIds?.includes(employeeId)))
        throw new Error("Selecione funcionários ativos como participantes.");

      let backendId = null;
      if (window.PlanIT.API) {
        try {
          const startTime = data.time || "08:00";
          let endTime = data.endTime;
          if (!endTime || endTime === startTime) {
            const [h, m] = startTime.split(":").map(Number);
            endTime = `${String(Math.min(23, h + 1)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
          }
          const pIds = participantIds.map((p) => {
            if (typeof p === "string") {
              const num = p.replace(/\D/g, "");
              return num ? parseInt(num, 10) : null;
            }
            return parseInt(p, 10);
          }).filter((n) => n !== null && !isNaN(n));

          const payload = {
            titulo: data.title.trim(),
            descricao: (data.description || "").trim(),
            inicio: `${data.date}T${startTime}:00`,
            fim: `${data.date}T${endTime}:00`,
            dataInicio: `${data.date}T${startTime}:00`,
            dataFim: `${data.date}T${endTime}:00`,
            tipo: data.type || "REUNIAO",
            participantesIds: pIds
          };

          if (id && !String(id).startsWith("AGE")) {
            const res = await window.PlanIT.API.put(`/cronograma/${id}`, payload);
            backendId = String(res?.id || res?.idCompromisso || id);
          } else {
            const res = await window.PlanIT.API.post("/cronograma", payload);
            if (res?.id || res?.idCompromisso) {
              backendId = String(res.id || res.idCompromisso);
            }
          }
        } catch (e) {
          console.error("Falha ao persistir compromisso no backend:", e);
          throw new Error("Erro ao salvar compromisso no banco de dados: " + (e.message || "Verifique os dados"));
        }
      }

      const event = {
        id: backendId || id || this.id("AGE", this.data.events),
        title: data.title.trim(),
        date: data.date,
        time: data.time || "",
        type: ["meeting", "holiday", "notice"].includes(data.type) ? data.type : "notice",
        description: (data.description || "").trim(),
        participantIds
      };
      if (existing) Object.assign(existing, event);
      else this.data.events.push(event);
      this.log(`Agenda da empresa: ${event.title}.`, "calendar");
      this.save();
      return event;
    },
    async loadEvents() {
      if (window.PlanIT.API) {
        try {
          const res = await window.PlanIT.API.get("/cronograma");
          if (Array.isArray(res)) {
            this.data.events = res.map((c) => {
              const dtIni = c.inicio || c.dataInicio || "";
              return {
                id: String(c.id || c.idCompromisso),
                title: c.titulo,
                description: c.descricao || "",
                date: dtIni ? dtIni.slice(0, 10) : this.today,
                time: dtIni.length >= 16 ? dtIni.slice(11, 16) : "",
                type: ["meeting", "holiday", "notice"].includes(c.tipo?.toLowerCase()) ? c.tipo.toLowerCase() : "notice",
                participantIds: (c.participantesIds || (c.participantes || []).map(p => p.idFuncionario || p.id)).map(id => `FUN-${String(id).padStart(3, "0")}`)
              };
            });
            this.save();
          }
        } catch (e) {
          console.warn("Erro ao carregar eventos da agenda:", e);
        }
      }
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
