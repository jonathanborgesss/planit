(function () {
  "use strict";
  window.PlanIT = window.PlanIT || {};
  const todayISO = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const offsetDate = (iso, days) => {
    const d = new Date(`${iso}T12:00:00`);
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const isISODate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || "") && offsetDate(value, 0) === value;
  const statuses = {
    pending: { label: "Pendente", className: "yellow" },
    sending: { label: "Em envio", className: "blue" },
    sent: { label: "Enviada", className: "blue" },
    received: { label: "Recebida", className: "blue" },
    accepted: { label: "Aceita", className: "blue" },
    doing: { label: "Em andamento", className: "orange" },
    paused: { label: "Pausada", className: "yellow" },
    deferred: { label: "Adiada", className: "purple" },
    refused: { label: "Recusada", className: "red" },
    done: { label: "Concluída", className: "green" },
    failed: { label: "Falha no envio", className: "red" },
    cancelled: { label: "Cancelada", className: "neutral" }
  };
  function emptyWorkspace() {
    return {
      version: 1,
      tasks: [], employees: [], materials: [], requests: [], devices: [],
      accessRequests: [], activity: [], events: [], audit: []
    };
  }

  class DashboardModel {
    constructor() {
      this.storageAvailable = true;
      this.initializing = true;
      try {
        const stored = window.PlanIT.WorkspaceStore.read();
        this.data =
          stored?.version === 1 &&
          Array.isArray(stored.tasks) &&
          Array.isArray(stored.employees) &&
          Array.isArray(stored.materials) &&
          Array.isArray(stored.requests) &&
          Array.isArray(stored.devices) &&
          Array.isArray(stored.activity) &&
          Array.isArray(stored.accessRequests)
            ? stored
            : emptyWorkspace();
      } catch {
        this.data = emptyWorkspace();
        this.storageAvailable = false;
      }
      this.today = todayISO();
      if (this.normalize()) this.save();
      this.initializing = false;
      this.syncAuditBaseline();
      let role = "manager";
      try {
        role = sessionStorage.getItem("kivo.demo.role") || role;
        this.previewEmployeeId = sessionStorage.getItem("kivo.demo.employeeId");
      } catch {}
      this.setActor(role === "employee" ? "employee" : "manager");
    }
    normalize() {
      // Completa registros anteriores sem substituir alterações do usuário.
      let migrated = false;
      if (!Array.isArray(this.data.audit)) {
        this.data.audit = this.data.activity.map((a) => ({
          id: "LEG-" + a.id,
          at: a.at,
          actor: { id: "legacy", name: "Autor não registrado", role: "unknown" },
          area:
            {
              task: "Tarefas",
              material: "Materiais",
              people: "Funcionários",
              device: "Dispositivos",
              calendar: "Cronograma"
            }[a.type] || "Atividades",
          action: a.text,
          entity: "",
          changes: [],
          legacy: true
        }));
        migrated = true;
      }
      const areaNames = {
        task: "Tarefas",
        material: "Materiais",
        people: "Funcionários",
        device: "Dispositivos",
        calendar: "Cronograma"
      };
      this.data.audit.forEach((row) => {
        if (areaNames[row.area]) {
          row.area = areaNames[row.area];
          migrated = true;
        }
      });
      if (!Array.isArray(this.data.events)) {
        this.data.events = [];
        migrated = true;
      }
      if (!this.data.manager) {
        this.data.manager = {
          id: "GESTOR",
          name: "Gestor",
          email: "",
          phone: "",
          job: "Gestora",
          department: "Administração",
          photo: "",
          color: "sand"
        };
        migrated = true;
      }
      this.data.requests.forEach((request) => {
        if (!Array.isArray(request.deliveries)) {
          request.deliveries = [];
          migrated = true;
        }
      });
      this.data.tasks.forEach((task) => {
        if (task.elapsedMs === undefined) {
          task.elapsedMs = 0;
          task.startedAt = task.status === "doing" ? new Date().toISOString() : null;
          migrated = true;
        }
        if (task.status === "doing" && this.blocked(task.id)) {
          this.stopTimer(task);
          task.status = "paused";
          task.history.push({
            text: "Execução pausada enquanto o recebimento dos materiais está pendente.",
            at: new Date().toISOString()
          });
          migrated = true;
        }
      });
      return migrated;
    }
    save() {
      if (!this.initializing) this.captureChanges();
      try {
        window.PlanIT.WorkspaceStore.write(this.data);
        this.storageAvailable = true;
        this.syncAuditBaseline();
        this.pendingAction = "";
        if (this.actor && ["manager", "employee"].includes(this.actor.role)) this.setActor(this.actor.role);
        return true;
      } catch {
        this.storageAvailable = false;
        return false;
      }
    }
    saveLocal(update) {
      const before = JSON.parse(JSON.stringify(this.data));
      const pendingAction = this.pendingAction;
      try {
        const result = update();
        if (!this.save()) throw new Error("O navegador não permitiu salvar. Libere espaço ou habilite o armazenamento local e tente novamente.");
        return result;
      } catch (error) {
        this.data = before;
        this.pendingAction = pendingAction;
        throw error;
      }
    }
    employee(id) {
      return this.data.employees.find((e) => e.id === id);
    }
    task(id) {
      return this.data.tasks.find((t) => t.id === id);
    }
    material(id) {
      return this.data.materials.find((m) => m.id === id);
    }
    id(prefix, list) {
      return `${prefix}-${String(Math.max(0, ...list.map((item) => Number(item.id.split("-").at(-1)) || 0)) + 1).padStart(3, "0")}`;
    }
    log(text, type = "task") {
      this.pendingAction = text;
      this.data.activity.unshift({
        id: `EV-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        text,
        type,
        at: new Date().toISOString(),
        read: false
      });
    }
    profile(role) {
      if (role === "employee") {
        const p = this.previewEmployee();
        return { ...p, name: p?.name || "Funcionário", professionalJob: p?.job, job: "Funcionário", employeeId: p?.id };
      }
      return { ...this.data.manager, employeeId: null };
    }
  }
  Object.assign(window.PlanIT, { DashboardModel, taskStatuses: statuses, offsetDate, todayISO, isISODate });
})();
