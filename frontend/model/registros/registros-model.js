(function () {
  "use strict";
  const { DashboardModel } = window.PlanIT;
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const areas = {
    tasks: "Tarefas",
    employees: "Funcionários",
    materials: "Materiais",
    requests: "Solicitações",
    devices: "Dispositivos",
    accessRequests: "Cadastros",
    events: "Cronograma",
    manager: "Perfil",
    company: "Empresa",
    activity: "Notificações"
  };
  Object.assign(DashboardModel.prototype, {
    setActor(role, person) {
      const profile = person || this.profile(role);
      this.actor = { id: profile.id || profile.employeeId || "public", name: profile.name || "Visitante", role };
    },
    auditSnapshot() {
      return clone(
        Object.fromEntries(
          Object.keys(areas).map((key) => [key, this.data[key] || (["manager", "company"].includes(key) ? {} : [])])
        )
      );
    },
    syncAuditBaseline() {
      if (!window.PlanIT.API) this.auditBaseline = this.auditSnapshot();
    },
    addAudit(area, action, entity = "", changes = []) {
      if (window.PlanIT?.API) return;
      this.data.audit = this.data.audit || [];
      this.data.audit.unshift({
        id: `AUD-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
        at: new Date().toISOString(),
        actor: clone(this.actor || { id: "system", name: "Sistema", role: "system" }),
        area,
        action,
        entity,
        changes
      });
    },
    captureChanges() {
      // Quando integrado ao backend real (API ativa), a auditoria é mantida no SQL Server
      // (triggers e AuditoriaService). Não sintetizar eventos mockados no navegador.
      if (window.PlanIT?.API) return;
      if (!this.auditBaseline) return;
      for (const [key, area] of Object.entries(areas)) {
        const before = this.auditBaseline[key];
        const after = this.data[key];
        const list = (value) => (Array.isArray(value) ? value : [{ ...value, id: key }]);
        const previous = new Map(list(before).map((item) => [item.id, item]));
        const current = new Map(list(after || (Array.isArray(before) ? [] : {})).map((item) => [item.id, item]));
        for (const id of new Set([...previous.keys(), ...current.keys()])) {
          const a = previous.get(id),
            b = current.get(id);
          if (JSON.stringify(a) === JSON.stringify(b)) continue;
          const changes = [];
          for (const field of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
            if (field === "history" || JSON.stringify(a?.[field]) === JSON.stringify(b?.[field])) continue;
            const safe = (value) => (field === "photo" ? (value ? "Foto definida" : "Sem foto") : clone(value ?? null));
            changes.push({ field, before: safe(a?.[field]), after: safe(b?.[field]) });
          }
          this.addAudit(
            area,
            this.pendingAction || (!a ? "Cadastro criado" : !b ? "Registro removido" : "Registro atualizado"),
            String(id),
            changes
          );
        }
      }
    },
    recordAccess(page) {
      if (window.PlanIT?.API) return;
      this.addAudit("Acessos", "Página consultada", page);
      this.save();
    },
    auditRecords(state = {}) {
      if (state.role === "employee") return [];
      const q = (state.auditQuery || "").toLocaleLowerCase("pt-BR");
      return [...(this.data.audit || [])]
        .map((row) => ({ ...row, area: row.area === "Registros" ? "Auditoria" : row.area }))
        .filter(
          (row) =>
              (!state.auditActor || String(row.actor?.id || row.actor?.name || "").toLowerCase().includes(state.auditActor.toLowerCase())) &&
            (!state.auditArea || row.area === state.auditArea) &&
              (!state.auditOperation || row.operation === state.auditOperation) &&
              (!state.auditEntity || row.entity === state.auditEntity) &&
              (!state.auditDate || row.at?.startsWith(state.auditDate)) &&
            (!q ||
                `${row.action || ""} ${row.entity || ""} ${this.deviceName(row.entity)} ${row.actor?.name || ""} ${row.details || ""}`
                .toLocaleLowerCase("pt-BR")
                .includes(q))
        )
        .sort((a, b) => new Date(b.at) - new Date(a.at));
    }
  });
})();
