import { captureExecution, clearTemporaryRates, openTemporaryRates } from "./labor-cost.js";

(function () {
  "use strict";
  const { API, DashboardModel, DashboardView, DashboardController } = window.PlanIT;
  const loginPath = "../auth/login.html";
  const endpoints = {
    employees: "/funcionarios",
    materials: "/materiais",
    tasks: "/tarefas",
    devices: "/dispositivos",
    calendar: "/cronograma",
    audit: "/auditoria?size=30",
    profile: "/profile"
  };
  const applyData = {
    employees(model, funcionarios) {
      const employeeKey = (employee) => JSON.stringify([employee.idFuncionario, employee.email?.toLowerCase()]);
      const permissions = new Map(model.data.employees.map((employee) => [employeeKey(employee), employee.permissions]));
      model.data.employees = funcionarios.map((f) => ({
        id: f.id || `FUN-${String(f.idFuncionario).padStart(3, "0")}`,
        idFuncionario: f.idFuncionario,
        name: f.name,
        job: f.job,
        department: f.department,
        email: f.email,
        phone: f.phone || "",
        photo: f.photo || "",
        color: f.color || "sand",
        active: f.active !== false,
        createdAt: f.createdAt || "",
        permissions: permissions.get(employeeKey(f))
      }));
      if (model.authenticatedEmployeeEmail !== undefined) {
        model.previewEmployeeId = model.previewEmployee()?.id;
        if (model.previewEmployeeId) sessionStorage.setItem("kivo.demo.employeeId", model.previewEmployeeId);
        else sessionStorage.removeItem("kivo.demo.employeeId");
      }
      model.setActor(model.reportIdentity.role);
    },
    materials(model, materiais) {
      model.data.materials = materiais.map((m) => ({
        id: m.id || `MAT-${String(m.idMaterial).padStart(3, "0")}`,
        idMaterial: m.idMaterial,
        name: m.name,
        unit: m.unit,
        stock: m.stock,
        minimum: m.minimum,
        location: m.location || ""
      }));
    },
    tasks(model, tarefas) {
      model.reportExecution = new Map(tarefas.map((task) => [
        task.id || "TAR-" + String(task.idTarefa).padStart(3, "0"), captureExecution(task)
      ]));
      model.data.tasks = tarefas.map((t) => ({
        id: t.id || `TAR-${String(t.idTarefa).padStart(3, "0")}`,
        idTarefa: t.idTarefa,
        title: t.title,
        description: t.description || "",
        employeeId: t.employeeId,
        idFuncionario: t.idFuncionario,
        employeeName: t.employeeName,
        date: t.date,
        time: t.time || "",
        endTime: t.endTime || "",
        priority: t.priority || "normal",
        status: t.status || "pending",
        idStatus: t.idStatus,
        location: t.location || "",
        materialIds: t.materialIds || [],
        materials: t.materiais || [],
        elapsedMs: t.elapsedMs || 0,
        pausedMs: t.pausedMs || 0,
        startedAt: t.startedAt || null,
        completedAt: t.completedAt || null,
        history: (t.history || []).map((h) => ({ text: h.text, at: h.at, origin: h.origin })),
        tentativasEnvio: t.tentativasEnvio || 0,
        confirmadoEm: t.confirmadoEm
      }));
    },
    devices(model, dispositivos) {
      model.data.devices = dispositivos.map((d) => ({
        id: d.code || "ESP32-PLANIT-01",
        idDispositivo: d.idDispositivo,
        name: d.name || "ESP32 PlanIT",
        online: d.status === "online",
        status: d.status,
        serialPort: d.serialPort,
        lastConnected: d.lastConnected,
        lastDisconnected: d.lastDisconnected,
        lastCommunication: d.lastCommunication,
        pendingTasks: d.pendingTasksCount,
        processedTasks: d.processedTasksCount,
        battery: d.battery || 100,
        firmwareVersion: d.firmwareVersion || "1.0.0-USB",
        employeeId: null
      }));
    },
    audit(model, auditList) {
      model.data.audit = auditList.map((a) => ({
        id: `AUD-${a.id}`,
        at: a.registeredAt,
        actor: { id: a.actor, name: a.actor, role: "system" },
        area: a.area || "Geral",
        action: a.action,
        details: a.details,
        operation: a.operation,
        entity: a.entity,
        affectedId: a.affectedId,
        previousValues: a.previousValues,
        newValues: a.newValues,
        changes: a.previousValues || a.newValues ? [{ field: "detalhes", before: a.previousValues, after: a.newValues }] : [],
        legacy: false
      }));
    },
    calendar(model, events) {
      if (Array.isArray(events)) {
        model.data.events = events.map((c) => {
          const dtIni = c.inicio || c.dataInicio || "";
          return {
            id: String(c.id || c.idCompromisso),
            title: c.titulo,
            description: c.descricao || "",
            date: dtIni ? dtIni.slice(0, 10) : model.today,
            time: dtIni.length >= 16 ? dtIni.slice(11, 16) : "",
            type: ["meeting", "holiday", "notice"].includes(c.tipo?.toLowerCase()) ? c.tipo.toLowerCase() : "notice",
            participantIds: (c.participantesIds || (c.participantes || []).map(p => p.idFuncionario || p.id)).map(id => `FUN-${String(id).padStart(3, "0")}`)
          };
        });
      }
    },
    profile(model, profile) {
      const manager = model.data.manager;
      if (profile.name) manager.name = profile.name;
      if (profile.email) manager.email = profile.email;
      if (typeof profile.phone === "string") manager.phone = profile.phone;
      if (profile.companyName) model.data.company.name = profile.companyName;
    }
  };

  function sessionToken() {
    return sessionStorage.getItem("soldmec.token") || localStorage.getItem("soldmec.token");
  }

  function endSession(expired) {
    if (expired) {
      clearTemporaryRates();
      for (const key of ["soldmec.token", "soldmec.user", "kivo.demo.role", "kivo.demo.employeeId"])
        sessionStorage.removeItem(key);
      localStorage.removeItem("soldmec.token");
    }
    location.replace(loginPath + (expired ? "?sessao=expirada" : ""));
  }

  function applyIdentity(model, user) {
    const account = user.email || user.username;
    const roleUpper = String(user.role || "").toUpperCase();
    const manager = roleUpper.includes("ADMIN") || roleUpper.includes("GESTOR") || roleUpper === "MANAGER";
    const role = manager ? "manager" : "employee";
    Object.assign(model.data.manager, {
      name: user.personName || account || "Usuário",
      email: account,
      job: roleUpper.includes("IT") ? "Administrador de TI" : manager ? "Gestor" : "Funcionário"
    });
    model.data.company = { ...model.data.company, name: user.companyName || "Soldmec" };
    model.reportIdentity = Object.freeze({ name: user.personName || account || "", company: user.companyName || "", role });
    model.reportRateOwner = manager && account ? [user.companyId, account.toLowerCase()].join("|") : "";
    model.reportRates = openTemporaryRates(model.reportRateOwner);
    model.reportExecution = new Map();
    if (!manager) {
      model.authenticatedEmployeeEmail = (account || "").toLowerCase();
      model.authenticatedEmployeeId = user.idFuncionario;
    }
    sessionStorage.setItem("kivo.demo.role", role);
    if (user.theme) window.PlanIT.theme.apply(user.theme);
    model.setActor(role);
  }

  async function verifySession() {
    const user = await API.get("/auth/me", { cache: "no-store" });
    if (!user?.isValidLogin || !(user.email || user.username)) {
      throw new Error("O servidor não retornou uma sessão válida.");
    }
    return user;
  }

  function showSessionFailure(error, retry) {
    console.error("Falha ao preparar a sessão do PlanIT:", error);
    const content = document.querySelector("#workspace-content");
    const message = document.createElement("p");
    message.setAttribute("role", "alert");
    message.textContent = error.code === "connection" || error.code === "timeout"
      ? error.message : "Não foi possível carregar a sessão. Tente novamente.";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button";
    button.textContent = "Tentar novamente";
    button.addEventListener("click", retry, { once: true });
    content.replaceChildren(message, button);
  }

  function connectResources(model) {
    const resources = model.resources = {};
    let controller;
    let checkingSession;
    let redirecting = false;
    const expire = () => {
      if (redirecting) return;
      redirecting = true;
      endSession(true);
    };
    async function checkSession() {
      try {
        await verifySession();
      } catch (error) {
        if (error.status === 401 || error.status === 403) expire();
        else console.warn("Não foi possível verificar a sessão após uma consulta recusada:", error);
      } finally {
        checkingSession = null;
      }
    }

    function load(name) {
      if (name === "employees" && model.reportIdentity?.role === "employee" && model.resources.employees?.ready) {
        return Promise.resolve();
      }
      const current = resources[name];
      if (current?.pending) return current.pending;
      if (current?.ready || redirecting) return Promise.resolve();
      const resource = resources[name] = {};
      resource.pending = (async () => {
        try {
          const response = await API.get(endpoints[name], { cache: "no-store" });
          if (redirecting) return;
          const data = name === "audit" ? response?.content ?? response : response;
          const valid = name === "profile" ? data && typeof data === "object" && !Array.isArray(data)
            : Array.isArray(data) && data.every((item) => item && typeof item === "object");
          if (!valid) throw new TypeError("Formato inesperado na resposta.");
          applyData[name](model, data);
          resource.ready = true;
        } catch (error) {
          resource.error = error;
          if (error.status === 401) expire();
          if (error.status === 403 && !checkingSession && !redirecting) checkingSession = checkSession();
          console.error("Falha na consulta " + endpoints[name], error);
        } finally {
          resource.pending = null;
          if (!redirecting && controller) controller.resourceChanged(name);
        }
      })();
      return resource.pending;
    }

    return {
      load(names) {
        return Promise.all(names.map(load));
      },
      attach(value) {
        controller = value;
      }
    };
  }

  window.PlanIT.startDashboard = async function startDashboard(page) {
    const content = document.querySelector("#workspace-content");
    if (!sessionToken()) return endSession(false);
    content.textContent = "Verificando sessão…";
    const token = sessionToken();
    let user;
    let model;
    let resources;
    try {
      try {
        user = await verifySession();
      } catch (error) {
        if (error.status === 401 || error.status === 403) return endSession(true);
        throw error;
      }
      if (token !== sessionToken()) return location.reload();

      model = new DashboardModel();
      applyIdentity(model, user);
      resources = connectResources(model);

      // O menu do funcionário depende das permissões da conta vinculada
      if (model.reportIdentity.role === "employee") {
        const minhas = await API.get("/permissoes/minhas").catch(() => ({}));
        const defaultPermissions = {
          tasks: Boolean(minhas["tarefas.verProprias"] || minhas["tarefas.verTodas"]),
          requests: Boolean(minhas["solicitacoes.verProprias"] || minhas["solicitacoes.verTodas"] || minhas["solicitacoes.criar"]),
          materials: Boolean(minhas["materiais.verDasTarefas"] || minhas["estoque.ver"]),
          materialConsume: Boolean(minhas["materiais.entregar"] || minhas["materiais.confirmarRecebimento"]),
          calendar: Boolean(minhas["cronograma.verProprio"] || minhas["cronograma.verTodos"])
        };
        const empId = user.idFuncionario ? `FUN-${String(user.idFuncionario).padStart(3, "0")}` : (user.username || "FUN-001");
        const empObj = {
          id: empId,
          idFuncionario: user.idFuncionario,
          name: user.personName || user.username || "Colaborador",
          job: "Operador de Produção",
          department: "Produção",
          email: user.email || user.username || "",
          phone: "",
          photo: "",
          color: "sand",
          active: true,
          createdAt: "",
          permissions: defaultPermissions
        };
        model.data.employees = [empObj];
        model.authenticatedEmployee = empObj;
        model.previewEmployeeId = empId;
        sessionStorage.setItem("kivo.demo.employeeId", empId);
        model.resources.employees = { ready: true };
      } else {
        await resources.load(["employees"]);
        if (token !== sessionToken()) return;
        if (model.resources.employees.error) throw model.resources.employees.error;
      }
    } catch (error) {
      return showSessionFailure(error, () => startDashboard(page).catch((failure) => {
        showSessionFailure(failure, () => location.reload());
      }));
    }

    const controller = new DashboardController(model, new DashboardView(model), page);
    controller.loadResources = resources.load;
    if (controller.init() === false) return;
    resources.attach(controller);
    window.PlanIT.currentController = controller;
    await controller.loadResources(controller.pageResources());
  };
})();
