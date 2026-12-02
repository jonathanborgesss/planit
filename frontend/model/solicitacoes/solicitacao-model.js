(function () {
  "use strict";
  const { isISODate } = window.PlanIT;
  const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");
  Object.assign(window.PlanIT.DashboardModel.prototype, {
    requestStatus(request) {
      if (request.items.every((i) => i.received >= i.quantity)) return "received";
      if (request.items.some((i) => i.delivered > i.received)) return "delivery";
      if (request.items.some((i) => i.received > 0)) return "partial";
      return "pending";
    },
    requests(role) {
      return this.data.requests.filter((r) => role !== "employee" || r.employeeId === this.profile(role).employeeId);
    },
    canRequestMaterials(task) {
      return Boolean(task && !["done", "refused", "cancelled"].includes(task.status) &&
        task.materialIds?.some((id) => this.material(id)));
    },
    requestableTasks(role) {
      return this.canUse(role, "requestCreate") ? this.tasks({ role, period: "all" }).filter((task) => this.canRequestMaterials(task)) : [];
    },
    createRequest(taskId, items, note) {
      const task = this.task(taskId);
      if (this.actor.role === "employee" && (!this.canUse("employee", "requestCreate") || task?.employeeId !== this.actor.id))
        throw new Error("Seu perfil não tem permissão para solicitar materiais nesta tarefa.");
      if (!this.canRequestMaterials(task)) throw new Error("Esta tarefa não está disponível para solicitar materiais.");
      if (
        !items.length ||
        items.some((i) => !task.materialIds.includes(i.materialId) || !this.material(i.materialId) ||
          !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 9999)
      )
        throw new Error("Selecione ao menos um material e informe uma quantidade válida.");
      const request = {
        id: this.id("SOL", this.data.requests),
        taskId,
        employeeId: task.employeeId,
        items: items.map((i) => ({ ...i, delivered: 0, received: 0 })),
        note: note.trim(),
        date: this.today,
        time: new Intl.DateTimeFormat("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "America/Sao_Paulo"
        }).format(new Date())
      };
      return this.saveLocal(() => {
        this.data.requests.unshift(request);
        if (task.status === "doing") {
          this.stopTimer(task);
          task.status = "paused";
        }
        task.history.push({ text: "Solicitação de materiais registrada.", at: new Date().toISOString() });
        this.log(`Materiais solicitados para ${task.title}.`, "material");
        return request;
      });
    },
    deliverRequest(id, quantities, details = {}) {
      const r = this.data.requests.find((r) => r.id === id);
      if (!r) throw new Error("Solicitação não encontrada.");
      const changes = r.items.map((i) => ({
        item: i,
        material: this.material(i.materialId),
        qty: Number(quantities[i.materialId] || 0)
      }));
      if (
        !changes.some((c) => c.qty > 0) ||
        changes.some(
          (c) =>
            !Number.isInteger(c.qty) ||
            c.qty < 0 ||
            c.qty > c.item.quantity - c.item.delivered ||
            c.qty > c.material.stock
        )
      )
        throw new Error("Confira as quantidades, o saldo disponível e os itens pendentes.");
      const date = details.date || this.today;
      const time =
        details.time ||
        new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(
          new Date()
        );
      if (!isISODate(date) || !isTime(time)) throw new Error("Confira a data e o horário da entrega.");
      for (const c of changes) {
        c.item.delivered += c.qty;
        c.material.stock -= c.qty;
      }
      r.deliveries ||= [];
      r.deliveries.push({
        registeredAt: new Date().toISOString(),
        date,
        time,
        note: String(details.note || "")
          .trim()
          .slice(0, 1000),
        items: changes.filter((c) => c.qty > 0).map((c) => ({ materialId: c.material.id, quantity: c.qty }))
      });
      this.log(`Entrega registrada na solicitação ${id}.`, "material");
      this.save();
    },
    confirmReceipt(id) {
      const r = this.data.requests.find((r) => r.id === id);
      if (this.actor.role === "employee" && (!this.canUse("employee", "requestReceive") || r?.employeeId !== this.actor.id))
        throw new Error("Seu perfil não tem permissão para confirmar este recebimento.");
      if (!r || !r.items.some((i) => i.delivered > i.received))
        throw new Error("Ainda não há uma entrega disponível para confirmar.");
      r.items.forEach((i) => {
        i.received = i.delivered;
      });
      this.task(r.taskId)?.history.push({ text: "Recebimento de materiais confirmado.", at: new Date().toISOString() });
      this.log(`Recebimento confirmado na solicitação ${id}.`, "material");
      this.save();
    },
    createAccessRequest(data) {
      if (!data.firstName?.trim() || !data.lastName?.trim() || window.PlanIT.emailError(data.email))
        throw new Error("Confira seu nome e e-mail.");
      const email = data.email.trim();
      if (
        this.data.employees.some((p) => p.email.toLowerCase() === email.toLowerCase()) ||
        this.data.accessRequests.some((r) => r.email.toLowerCase() === email.toLowerCase() && r.status === "pending")
      )
        throw new Error("Já existe um cadastro ou uma solicitação pendente com este e-mail.");
      const request = {
        id: this.id("CAD", this.data.accessRequests),
        name: `${data.firstName.trim()} ${data.lastName.trim()}`,
        email,
        phone: data.phone,
        department: data.department?.trim() || "A definir",
        job: data.jobTitle?.trim() || "A definir",
        date: this.today,
        status: "pending"
      };
      this.data.accessRequests.unshift(request);
      this.log(`Nova solicitação de cadastro: ${request.name}.`, "people");
      if (!this.save())
        throw new Error(
          "O navegador não permitiu salvar a solicitação. Tente novamente com o armazenamento local habilitado."
        );
      return request;
    },

    async createGeneralRequest(data) {
      if (!data.assunto?.trim() || !data.descricao?.trim()) {
        throw new Error("Assunto e descrição são obrigatórios.");
      }
      if (window.PlanIT.API) {
        await window.PlanIT.API.post("/solicitacoes-gerais", {
          assunto: data.assunto.trim(),
          descricao: data.descricao.trim()
        });
        await this.loadGeneralRequests();
      }
      this.log(`Nova solicitação geral: ${data.assunto.trim()}.`, "requests");
    },

    async loadGeneralRequests() {
      if (window.PlanIT.API) {
        try {
          const res = await window.PlanIT.API.get("/solicitacoes-gerais");
          if (Array.isArray(res)) {
            this.data.generalRequests = res;
            this.save();
          }
        } catch (e) {
          console.warn("Erro ao carregar solicitacoes gerais:", e);
        }
      }
    },

    async getGeneralRequest(id) {
      if (window.PlanIT.API) {
        return await window.PlanIT.API.get(`/solicitacoes-gerais/${id}`);
      }
      return (this.data.generalRequests || []).find(g => g.idSolicitacaoGeral === id);
    },

    async sendGeneralRequestMessage(id, texto) {
      if (!texto?.trim()) throw new Error("A mensagem não pode estar vazia.");
      if (window.PlanIT.API) {
        await window.PlanIT.API.post(`/solicitacoes-gerais/${id}/mensagens`, {
          texto: texto.trim()
        });
        await this.loadGeneralRequests();
      }
    },

    async completeGeneralRequest(id) {
      if (window.PlanIT.API) {
        await window.PlanIT.API.put(`/solicitacoes-gerais/${id}/concluir`, {});
        await this.loadGeneralRequests();
      }
    }
  });
})();
