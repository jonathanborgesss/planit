(function () {
  "use strict";
  const { taskStatuses: statuses, offsetDate, isISODate } = window.PlanIT;
  const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");
  const localSchedule = (now = new Date()) => {
    const pad = (number) => String(number).padStart(2, "0");
    return {
      date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
      time: `${pad(now.getHours())}:${pad(now.getMinutes())}`
    };
  };
  window.PlanIT.localSchedule = localSchedule;
  Object.assign(window.PlanIT.DashboardModel.prototype, {
    range(period = "week", anchor = this.today) {
      if (period === "all") return { start: "0000-01-01", end: "9999-12-31" };
      if (period === "today") return { start: this.today, end: this.today };
      if (period === "last-month") {
        const d = new Date(`${this.today.slice(0, 7)}-01T12:00:00`);
        d.setMonth(d.getMonth() - 1);
        const start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
        return { start, end: offsetDate(this.today.slice(0, 7) + "-01", -1) };
      }
      if (period === "last-week") return this.range("week", offsetDate(this.today, -7));
      if (period === "month") return { start: `${this.today.slice(0, 7)}-01`, end: `${this.today.slice(0, 7)}-31` };
      const day = new Date(`${anchor}T12:00:00`).getDay();
      const start = offsetDate(anchor, -(day === 0 ? 6 : day - 1));
      return { start, end: offsetDate(start, 6) };
    },
    tasks(state = {}) {
      if (state.role === "employee" && !this.canUse(state.role, "tasks")) return [];
      const employeeId = state.role === "employee" ? this.previewEmployee()?.id : null;
      const range =
        state.period === "custom"
          ? { start: state.dateStart || this.today, end: state.dateEnd || this.today }
          : this.range(state.period || "all");
      const q = (state.query || "").toLocaleLowerCase("pt-BR");
      return this.data.tasks
        .filter(
          (t) =>
            (state.role !== "employee" || (employeeId && t.employeeId === employeeId)) &&
            t.date >= range.start &&
            t.date <= range.end &&
            (!state.status ||
              (state.status === "blocked"
                ? this.blocked(t.id)
                : state.status === "pending"
                  ? ["pending", "accepted"].includes(t.status)
                  : t.status === state.status)) &&
            (!state.employee || t.employeeId === state.employee) &&
            (!state.priority || t.priority === state.priority) &&
            (!q ||
              `${t.title} ${t.id} ${this.employee(t.employeeId)?.name || ""} ${t.location}`
                .toLocaleLowerCase("pt-BR")
                .includes(q))
        )
        .sort((a, b) =>
          state.sort === "oldest"
            ? (a.history[0]?.at || "").localeCompare(b.history[0]?.at || "") || a.date.localeCompare(b.date)
            : (b.history[0]?.at || "").localeCompare(a.history[0]?.at || "") || b.date.localeCompare(a.date)
        );
    },
    blocked(taskId) {
      return this.data.requests.some((r) => r.taskId === taskId && this.requestStatus(r) !== "received");
    },
    taskMaterials(task) {
      const records = new Map((task.materialIds || []).map((id) => [id, { ...this.material(id), id }]));
      for (const item of task.materials || []) {
        const material = this.data.materials.find((m) => item.idMaterial != null ? m.idMaterial === item.idMaterial : m.name === item.material);
        const id = material?.id || (item.idMaterial != null ? `MAT-${String(item.idMaterial).padStart(3, "0")}` : item.material);
        if (id) records.set(id, { ...material, id, name: material?.name || item.material, quantity: item.quantidade });
      }
      return [...records.values()];
    },
    async createTask(data) {
      if (
        !data.title?.trim() ||
        !this.employee(data.employeeId)?.active ||
        !isISODate(data.date) ||
        !isTime(data.time)
      )
        throw new Error("Preencha o título, o funcionário, a data e o horário da tarefa.");

      const endDate = data.endDate || data.date;
      if (!isISODate(endDate) || !isTime(data.endTime)) {
        throw new Error("A data e o horário de término previsto são obrigatórios.");
      }
      const startIso = `${data.date}T${data.time}:00`;
      const endIso = `${endDate}T${data.endTime}:00`;
      if (endIso <= startIso) {
        throw new Error("O término previsto deve ser posterior ao início programado.");
      }

      const materials = (data.materials || []).map(({ materialId, quantity }) => {
        const material = this.material(materialId);
        if (!material || !Number.isInteger(quantity) || quantity < 1 || quantity > 2147483647)
          throw new Error("Informe uma quantidade inteira válida para cada material selecionado.");
        return { idMaterial: material.idMaterial, material: material.name, quantidade: quantity };
      });
      const materialIds = data.materials ? data.materials.map((item) => item.materialId) : (data.materialIds || []);

      if (window.PlanIT.API) {
        try {
          const res = await window.PlanIT.API.post("/tarefas", {
            title: data.title.trim(),
            description: (data.description || "").trim(),
            employeeId: data.employeeId,
            date: data.date,
            time: data.time,
            endDate: endDate,
            endTime: data.endTime,
            expectedEnd: endIso,
            priority: ["high", "normal", "low"].includes(data.priority) ? data.priority : "normal",
            location: (data.location || "").trim(),
            materialIds,
            ...(data.materials ? { materiais: materials } : {})
          });

          if (res) {
            const task = {
              id: res.id,
              idTarefa: res.idTarefa,
              title: res.title,
              description: res.description,
              employeeId: res.employeeId,
              employeeName: res.employeeName,
              date: res.date,
              time: res.time,
              endTime: res.endTime,
              priority: res.priority,
              status: res.status,
              location: res.location,
              materialIds: res.materialIds || [],
              materials: res.materiais || [],
              history: res.history || [],
              elapsedMs: res.elapsedMs || 0,
              startedAt: res.startedAt || null,
              completedAt: res.completedAt || null
            };
            this.data.tasks.unshift(task);
            this.save();
            return task;
          }
          throw new Error("O servidor não retornou a tarefa cadastrada.");
        } catch (err) {
          console.error("Erro ao cadastrar tarefa:", err);
          throw new Error(err.message || "Erro ao cadastrar tarefa no servidor.");
        }
      }

      const task = {
        id: this.id("TAR", this.data.tasks),
        title: data.title.trim(),
        description: data.description.trim(),
        employeeId: data.employeeId,
        date: data.date,
        time: data.time,
        priority: ["high", "normal", "low"].includes(data.priority) ? data.priority : "normal",
        status: "pending",
        location: data.location.trim(),
        materialIds: materialIds.filter((id) => this.material(id)),
        materials,
        history: [{ text: "Tarefa cadastrada e atribuída.", at: new Date().toISOString() }]
      };
      task.elapsedMs = 0;
      task.startedAt = null;
      task.endTime = data.endTime || "";
      this.data.tasks.unshift(task);
      this.log(`Nova tarefa: ${task.title}.`);
      this.save();
      return task;
    },
    async changeStatus(id, status) {
      const task = this.task(id);
      if (!task || !statuses[status]) throw new Error("Tarefa ou situação inválida.");
      if (this.actor.role === "employee" && (!this.canUse("employee", "taskStatus") || task.employeeId !== this.actor.id))
        throw new Error("Seu perfil não tem permissão para alterar esta tarefa.");
      const allowed = {
        pending: ["accepted", "doing", "refused", "deferred"],
        accepted: ["doing", "deferred"],
        doing: ["paused", "done", "deferred"],
        paused: ["doing", "deferred"],
        deferred: [],
        refused: [],
        done: []
      };
      if (!allowed[task.status]?.includes(status))
        throw new Error("Esta mudança não está disponível para a situação atual da tarefa.");
      if (["doing", "done"].includes(status) && this.blocked(id))
        throw new Error("Confirme o recebimento dos materiais pendentes antes de continuar.");

      if (window.PlanIT.API) {
        try {
          await window.PlanIT.API.put(`/tarefas/${task.idTarefa || task.id}`, { status });
        } catch (err) {
          console.error("Erro ao atualizar status da tarefa no backend:", err);
          throw new Error(err.message || "Falha ao persistir status no servidor.");
        }
      }

      this.stopTimer(task);
      if (status === "doing") task.startedAt = new Date().toISOString();
      if (task.status === "pending" && status === "doing")
        task.history.push({ text: "Tarefa aceita ao iniciar a execução.", at: new Date().toISOString() });
      task.status = status;
      task.history.push({
        text: `Situação alterada para ${statuses[status].label.toLowerCase()}.`,
        at: new Date().toISOString()
      });
      this.log(`${task.title}: ${statuses[status].label.toLowerCase()}.`);
      this.save();
    },
    elapsed(task, now = Date.now()) {
      if (!task) return 0;
      if (task.status === "doing" && task.startedAt) {
        const start = new Date(task.startedAt).getTime();
        return Math.max(0, (Number(task.elapsedMs) || 0) + (now - start));
      }
      return Math.max(0, Number(task.elapsedMs) || 0);
    },
    stopTimer(task) {
      task.elapsedMs = this.elapsed(task);
      task.startedAt = null;
    },
    async pauseTask(id, idMotivoPausa, motivoPausa) {
      const task = this.task(id);
      if (!task) throw new Error("Tarefa não encontrada.");
      if (task.status !== "doing") throw new Error("Apenas tarefas em andamento podem ser pausadas.");
      const idMotivo = parseInt(idMotivoPausa, 10);
      if (!idMotivo) throw new Error("Selecione um motivo de pausa do catálogo.");

      if (window.PlanIT.API) {
        await window.PlanIT.API.post(`/tarefas/${task.idTarefa || task.id}/pausar`, {
          idMotivoPausa: idMotivo,
          motivoPausa: (motivoPausa || "").trim()
        });
      }
      await this.changeStatus(id, "paused");
    },
    async reschedule(id, date, time, endTime = "", endDate = "") {
      const task = this.task(id),
        start = time || task?.time;
      const targetEndDate = endDate || date;
      const startIso = `${date}T${start}:00`;
      const endIso = `${targetEndDate}T${endTime || start}:00`;

      if (!task || !isISODate(date) || !isTime(start) || !isTime(endTime) || endIso <= startIso)
        throw new Error("O término previsto é obrigatório e deve ser posterior ao início programado.");
      if (task.status === "done") throw new Error("Uma tarefa concluída não pode ser reagendada.");
      if (window.PlanIT.API) {
        const updated = await window.PlanIT.API.put(`/tarefas/${task.idTarefa || task.id}`, {
          date, time: start, endDate: targetEndDate, endTime, expectedEnd: endIso, status: "pending"
        });
        if (!updated?.id) throw new Error("O servidor não retornou a tarefa reagendada.");
        const { materiais, ...fields } = updated;
        Object.assign(task, fields, { materials: materiais || task.materials || [] });
        this.save();
        return task;
      }
      this.stopTimer(task);
      Object.assign(task, { date, time: start, endDate: targetEndDate, endTime, status: "pending" });
      task.history.push({
        text: `Reagendada para ${date.split("-").reverse().join("/")} às ${start}${endTime ? "–" + endTime : ""}.`,
        at: new Date().toISOString()
      });
      this.log(`Tarefa reagendada: ${task.title}.`);
      this.save();
    }
  });
})();
