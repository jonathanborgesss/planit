(function () {
  "use strict";
  const { DashboardDialogs, dashboardRoutes, canOpenDashboardRoute, offsetDate, dashboardUI, employeePermissions } =
    window.PlanIT;
  const { e, button } = dashboardUI;
  const loginPath = "../auth/login.html";
  const routeResources = {
    tasks: ["employees", "tasks"],
    calendar: ["employees", "tasks", "calendar"],
    people: ["employees", "tasks", "devices"],
    materials: ["materials"],
    requests: ["employees", "tasks", "materials"],
    devices: ["devices"],
    audit: ["audit"],
    settings: []
  };
  const dialogResources = {
    "new-task": ["employees", "tasks", "materials"],
    "new-employee": ["employees"],
    "new-material": ["materials"],
    "task-detail": ["tasks", "employees", "materials"],
    "employee-detail": ["employees", "tasks", "devices"],
    "new-event": ["employees", "calendar"],
    "edit-event": ["employees", "calendar"],
    "my-profile": ["profile"]
  };
  const actionPermissions = {
    "consume-material": "materialConsume",
    "go-tasks": "tasks",
    "go-calendar": "calendar",
    "go-requests": "requests",
    "go-material": "materials",
    "event-detail": "calendar",
    metric: "tasks",
    "export-tasks": "taskExport",
    status: "taskStatus",
    "new-request": "requestCreate",
    "receive-request": "requestReceive"
  };
  class DashboardController {
    constructor(model, view, page = "overview") {
      this.page = page;
      this.model = model;
      this.view = view;
      this.dialogs = new DashboardDialogs(model);
      this.photo = "";
      let role = "manager";
      try {
        role = sessionStorage.getItem("kivo.demo.role") || role;
      } catch {
        /* Preferência opcional. */
      }
      this.state = {
        role: model.reportIdentity?.role || (["manager", "employee"].includes(role) ? role : "manager"),
        route: "overview",
        period: "today",
        dateStart: model.today,
        dateEnd: model.today,
        deviceEmployee: "",
        deviceConnection: "",
        deviceSort: "id-asc",
        peopleSort: "asc",
        auditActor: "",
        auditArea: "",
        auditDate: "",
        auditQuery: "",
        auditPage: 1,
        query: "",
        status: "",
        employee: "",
        priority: "",
        page: 1,
        sort: "newest",
        selected: new Set(),
        calendarAnchor: model.today,
        materialTab: "own",
        filtersOpen: false,
        calendarSpan: "day",
        calendarMode: "agenda",
        calendarMonth: model.today,
        overviewExpanded: false,
        analyticsGroup: "employee",
        analyticsDepartment: "",
        peopleFiltersOpen: false,
        peopleDepartment: "",
        peopleConnection: "",
        peopleStatus: "",
        theme: document.documentElement.dataset.theme || "light",
        returnRoute: "overview"
      };
    }
    init() {
      if (!this.readRoute()) return false;
      const mobile = matchMedia("(max-width: 850px)");
      const syncMenu = () => {
        document.querySelector("#app-rail").inert = mobile.matches && !document.body.classList.contains("sidebar-open");
      };
      syncMenu();
      mobile.addEventListener("change", syncMenu);
      const updateDate = () => {
        const today = window.PlanIT.todayISO();
        if (today !== this.model.today) {
          this.model.today = today;
          this.state.calendarAnchor = this.state.calendarMonth = today;
          this.render();
        }
      };
      const syncVisibility = () => {
        clearInterval(this.timerTick);
        clearInterval(this.dateTick);
        if (!document.hidden) {
          updateDate();
          this.view.updateTimers();
          this.timerTick = setInterval(() => this.view.updateTimers(), 1000);
          this.dateTick = setInterval(updateDate, 60000);
        }
      };
      syncVisibility();
      document.addEventListener("visibilitychange", syncVisibility);
      document.querySelector("#confirm-dialog").addEventListener("cancel", () => {
        this.cancelConfirmation();
      });
      document.querySelector("#header-popover").addEventListener("toggle", (event) => {
        if (event.newState === "closed")
          document
            .querySelectorAll('[aria-controls="header-popover"]')
            .forEach((b) => b.setAttribute("aria-expanded", "false"));
      });
      document.addEventListener("click", (event) => this.click(event));
      document.addEventListener("change", (event) => this.change(event));
      document.addEventListener("input", (event) => this.input(event));
      document.addEventListener("submit", (event) => {
        const form = event.target.closest("form[data-form]");
        if (form) {
          event.preventDefault();
          this.submit(form);
        }
      });

      const refreshWorkspace = () => {
        const current = new window.PlanIT.DashboardModel();
        if (!current.storageAvailable) return;
        const dateChanged = this.model.today !== current.today;
        if (this.model.resources) {
          for (const key of ["requests", "events", "activity"]) this.model.data[key] = current.data[key];
          const byEmail = new Map(current.data.employees.map((employee) => [employee.email, employee.permissions]));
          for (const employee of this.model.data.employees) {
            if (byEmail.has(employee.email)) employee.permissions = byEmail.get(employee.email);
          }
        } else this.model.data = current.data;
        this.model.syncAuditBaseline();
        this.model.setActor(this.state.role);
        this.model.storageAvailable = current.storageAvailable;
        this.model.today = current.today;
        if (dateChanged) this.state.calendarAnchor = this.state.calendarMonth = current.today;
        this.cancelConfirmation();
        this.view.closePopover();
        this.view.closeDialog();
        if (!canOpenDashboardRoute(this.model, this.state.role, this.state.route)) {
          this.view.content.replaceChildren();
          this.navigate("overview");
          return;
        }
        this.render();
      };
      window.addEventListener("storage", (event) => {
        if (event.key === "kivo.demo.workspace.v1") refreshWorkspace();
        else if (event.key === "kivo.theme") {
          window.PlanIT.theme.apply(event.newValue === "dark" ? "dark" : "light");
          this.state.theme = document.documentElement.dataset.theme;
          this.render();
        }
      });
      window.addEventListener("pageshow", (event) => {
        if (event.persisted) location.reload();
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          this.view.closeMenu();
          this.closeProfile();
        }
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
          event.preventDefault();
          this.openSearch().catch((error) => {
            console.error("Falha ao iniciar a pesquisa:", error);
            this.view.toast("Não foi possível abrir a pesquisa.", true);
          });
        }
      });
      this.view.dialogElement.addEventListener("close", () => {
        if (this.view.dialogElement.open) return;
        const field = this.view.dialogElement.querySelector("#employee-password");
        if (field) field.value = "";
      });
      this.view.dialogElement.addEventListener("click", (event) => {
        if (event.target !== this.view.dialogElement) return;
        const r = this.view.dialogElement.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)
          this.view.closeDialog();
      });
    }
    readRoute() {
      const legacy = location.hash.slice(1);
      if (Object.hasOwn(dashboardRoutes, legacy) && legacy !== this.page) {
        location.replace(
          canOpenDashboardRoute(this.model, this.state.role, legacy) ? dashboardRoutes[legacy].path : dashboardRoutes.overview.path
        );
        return false;
      }
      if (!canOpenDashboardRoute(this.model, this.state.role, this.page)) {
        location.replace(dashboardRoutes.overview.path);
        return false;
      }
      const params = new URLSearchParams(location.search);
      this.state.route = this.page;
      this.state.status =
        Object.hasOwn(window.PlanIT.taskStatuses, params.get("status")) || params.get("status") === "blocked"
          ? params.get("status")
          : "";
      this.state.query = params.get("q") || "";
      this.state.materialTab = params.get("tab") === "catalog" ? "catalog" : "own";
      const date = params.get("date");
      if (window.PlanIT.isISODate(date)) this.state.calendarAnchor = this.state.calendarMonth = date;
      this.model.recordAccess(dashboardRoutes[this.state.route].label);
      this.render(true);
      if (params.get("exit") === "1") {
        this.confirm(
          () => window.PlanIT.pageTransition.navigate(loginPath),
          "Você quer realmente sair?",
          "Você voltará ao login. Os dados salvos serão mantidos."
        );
      }
      const taskId = params.get("task");
      if (taskId) {
        this.requireResources(dialogResources["task-detail"]).then((ready) => {
          if (!ready) return;
          this.openTask(taskId);
          const url = new URL(location.href);
          url.searchParams.delete("task");
          history.replaceState(null, "", url);
        }).catch((error) => {
          console.error("Falha ao abrir a tarefa:", error);
          this.view.toast("Não foi possível abrir a tarefa.", true);
        });
      }
      return true;
    }
    navigate(route, values = {}) {
      clearTimeout(this.searchTimer);
      if (!canOpenDashboardRoute(this.model, this.state.role, route)) route = "overview";
      if (route !== this.state.route) {
        const params = new URLSearchParams();
        for (const [key, param] of Object.entries({
          status: "status",
          query: "q",
          materialTab: "tab",
          calendarAnchor: "date",
          taskId: "task"
        }))
          if (values[key]) params.set(param, values[key]);
        window.PlanIT.pageTransition.navigate(dashboardRoutes[route].path + (params.size ? "?" + params : ""));
        return;
      }
      Object.assign(this.state, values, { page: 1 });
      this.closeProfile();
      this.view.closePopover();
      this.view.closeMenu();
      this.view.closeDialog();
      this.render(true);
      document.querySelector("#workspace").scrollTop = 0;
      if (values.taskId) this.openTask(values.taskId);
    }
    render(animate = false) {
      this.view.render(this.state, animate, this.pageResources());
    }
    pageResources() {
      const { role, route } = this.state;
      if (route === "settings") return role === "manager" ? ["profile"] : [];
      if (route === "materials" && role === "employee") return ["materials", "tasks"];
      if (route !== "overview") return routeResources[route] || [];
      if (role === "manager") return ["employees", "tasks", "materials", "devices"];
      const names = [];
      if (this.model.canUse("employee", "tasks") || this.model.canUse("employee", "requests")) names.push("tasks");
      if (this.model.canUse("employee", "materials") || this.model.canUse("employee", "requests")) names.push("materials");
      return names;
    }
    resourceChanged(name) {
      if (name !== "employees" && !this.pageResources().includes(name)) return;
      if (this.resourceFrame) return;
      this.resourceFrame = requestAnimationFrame(() => {
        this.resourceFrame = null;
        this.render();
      });
    }
    async requireResources(names) {
      if (!this.loadResources) return true;
      const pending = names.filter((name) => !this.model.resources[name]?.ready);
      if (!pending.length) return true;
      this.view.toast("Carregando informações…");
      await this.loadResources(pending);
      if (pending.every((name) => this.model.resources[name]?.ready)) return true;
      this.view.toast("Não foi possível carregar as informações. Tente novamente.", true);
      return false;
    }
    notify(message) {
      this.view.toast(
        this.model.storageAvailable
          ? message
          : `${message} A alteração vale apenas nesta sessão: o navegador não permitiu salvar os dados.`
      );
    }
    closeProfile() {
      document.querySelector("#profile-menu").hidden = true;
      document.querySelector("#profile-button").setAttribute("aria-expanded", "false");
    }
    async openSearch() {
      this.closeProfile();
      this.view.popover("Pesquisar", this.dialogs.search(), "search");
      const field = document.querySelector("#global-search");
      if (!field || !document.querySelector("#header-popover").matches(":popover-open")) return;
      field.focus();
      const { role } = this.state;
      const names = [];
      if (this.model.canUse(role, "tasks")) names.push("tasks");
      if (role === "manager") names.push("employees");
      if (this.model.canUse(role, "materials")) names.push("materials");
      const results = document.querySelector("#global-search-results");
      results.innerHTML = this.view.resourceFeedback(names);
      results.dataset.loading = "true";
      await this.loadResources?.(names);
      if (!results.isConnected) return;
      delete results.dataset.loading;
      results.innerHTML = this.view.resourceFeedback(names, "search") || this.dialogs.searchResults(field.value, this.state);
    }
    async click(event) {
      const stockButton = event.target.closest("[data-material-stock-step]");
      if (stockButton?.dataset.materialStockStep && !stockButton.disabled) return this.stepMaterialStock(stockButton);
      if (!event.target.closest(".profile-area")) this.closeProfile();
      const target = event.target.closest("[data-action], [data-route]");
      if (!target || target.tagName === "INPUT" || target.disabled) return;
      if (target.dataset.route) {
        if (target.tagName !== "A") this.navigate(target.dataset.route);
        return;
      }
      const action = target.dataset.action,
        id = target.dataset.id;
      if (action === "logout") event.preventDefault?.();
      const managerOnly = [
        "audit-detail",
        "new-task",
        "new-employee",
        "employee-detail",
        "employee-permissions",
        "employee-reset-password",
        "toggle-permission",
        "assign-device",
        "deactivate-confirm",
        "deactivate",
        "edit-material",
        "new-event",
        "edit-event"
      ];
      if (managerOnly.includes(action) && this.state.role !== "manager")
        return this.view.toast("Esta ação está disponível no perfil Gestor.", true);
      if (Object.hasOwn(actionPermissions, action) && !this.model.canUse(this.state.role, actionPermissions[action]))
        return this.view.toast("Seu perfil não tem permissão para esta ação.", true);
      if (this.needsConfirmation(action) && this.confirmedTarget !== target) {
        const [title, description] = this.actionSummary(action, target);
        this.confirm(
          () => {
            this.confirmedTarget = target;
            try {
              this.click({ target, preventDefault() {} });
            } finally {
              this.confirmedTarget = null;
            }
          },
          title,
          description
        );
        return;
      }
      try {
        const required = dialogResources[action];
        if (required && (action !== "my-profile" || this.state.role === "manager") &&
            !await this.requireResources(required)) return;
        switch (action) {
          case "retry-resources": {
            const names = id.split(",").filter((name) => this.pageResources().includes(name));
            const loading = this.loadResources(names);
            this.render();
            await loading;
            break;
          }
          case "retry-search":
            this.view.closePopover();
            await this.openSearch();
            break;
          case "retry-render":
            location.reload();
            break;
          case "menu":
            document.body.classList.toggle("sidebar-open");
            document.querySelector("#rail-backdrop").hidden = !document.body.classList.contains("sidebar-open");
            document.querySelector("#app-rail").inert = !document.body.classList.contains("sidebar-open");
            target.setAttribute("aria-expanded", String(document.body.classList.contains("sidebar-open")));
            break;
          case "close-menu":
            this.view.closeMenu();
            break;
          case "confirm-action": {
            const run = this.pendingConfirmation;
            this.cancelConfirmation(false);
            run?.();
            break;
          }
          case "cancel-confirm":
            this.cancelConfirmation();
            break;
          case "close-popover":
            this.view.closePopover();
            break;
          case "logout":
            window.PlanIT.reportUI.clearTemporaryRates();
            if (window.PlanIT.API) {
              window.PlanIT.API.post("/auth/logout", {}).catch(() => {});
            }
            sessionStorage.removeItem("soldmec.token");
            sessionStorage.removeItem("soldmec.user");
            sessionStorage.removeItem("soldmec.theme");
            sessionStorage.removeItem("kivo.demo.role");
            sessionStorage.removeItem("kivo.demo.employeeId");
            localStorage.removeItem("soldmec.token");
            localStorage.removeItem("kivo.demo.workspace.v1");
            this.closeProfile();
            this.view.closeMenu();
            this.view.closeDialog();
            this.view.closePopover();
            window.location.href = loginPath;
            break;
          case "close-dialog":
            this.view.closeDialog();
            break;
          case "reconnect-esp32": {
            if (window.PlanIT.API) {
              this.notify("Verificando portas USB para o ESP32...");
              try {
                const updated = await window.PlanIT.API.post("/dispositivos/reconectar", {});
                if (updated) {
                  this.model.data.devices = [{
                    id: updated.code || "ESP32-PLANIT-01",
                    idDispositivo: updated.idDispositivo,
                    name: updated.name || "ESP32 PlanIT",
                    online: updated.status === "online",
                    status: updated.status,
                    serialPort: updated.serialPort,
                    lastConnected: updated.lastConnected,
                    lastDisconnected: updated.lastDisconnected,
                    lastCommunication: updated.lastCommunication,
                    pendingTasks: updated.pendingTasksCount,
                    processedTasks: updated.processedTasksCount,
                    battery: updated.battery || 100,
                    firmwareVersion: updated.firmwareVersion || "1.0.0-USB",
                    employeeId: null
                  }];
                  this.render();
                  if (updated.status === "online") {
                    this.notify(`ESP32 conectado na porta ${updated.serialPort}!`);
                  } else {
                    this.notify("ESP32 não detectado. Conecte o cabo USB ao computador.");
                  }
                }
              } catch (e) {
                this.notify("Erro ao verificar portas USB: " + e.message);
              }
            }
            break;
          }
          case "profile-menu": {
            this.view.closePopover();
            const menu = document.querySelector("#profile-menu");
            menu.hidden = !menu.hidden;
            target.setAttribute("aria-expanded", String(!menu.hidden));
            break;
          }
          case "my-profile": {
            const p = this.model.profile(this.state.role);
            this.photo = p.photo || "";
            this.closeProfile();
            this.view.dialog(
              "Meu perfil",
              this.dialogs.myProfile(this.state),
              true,
              "Atualize seus dados de contato e sua foto."
            );
            break;
          }
          case "set-theme": {
            const persistent = this.model.saveTheme(id);
            this.model.addAudit("Preferências", "Tema alterado", id);
            this.model.save();
            window.PlanIT.theme.apply(id);
            this.state.theme = id;
            this.render();
            this.view.toast(persistent ? "Tema atualizado." : "Tema aplicado somente nesta sessão.");
            break;
          }
          case "overview-details":
            this.state.overviewExpanded = !this.state.overviewExpanded;
            if (this.state.overviewExpanded) this.view.chartHistory.clear();
            this.render("#overview-details");
            if (this.state.overviewExpanded)
              document.querySelector("#overview-details").scrollIntoView({
                block: "nearest",
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
              });
            break;
          case "analytics-group":
            this.state.analyticsGroup = id === "department" ? "department" : "employee";
            this.render(".productivity-list");
            break;
          case "people-filters":
            this.state.peopleFiltersOpen = !this.state.peopleFiltersOpen;
            this.render();
            break;
          case "clear-people-filters":
            Object.assign(this.state, { query: "", peopleDepartment: "", peopleConnection: "", peopleStatus: "" });
            this.render();
            break;
          case "search":
            await this.openSearch();
            break;
          case "notifications":
            if (this.state.role === "employee" && this.model.canUse("employee", "tasks") &&
                !await this.requireResources(["tasks"])) break;
            this.closeProfile();
            this.view.popover("Notificações", this.dialogs.notifications(this.state.role), "notifications");
            break;
          case "read-notification":
            this.model.markNotificationRead(id, this.state.role);
            this.view.renderShell(this.state);
            this.view.popover("Notificações", this.dialogs.notifications(this.state.role), "notifications", false);
            break;
          case "audit-detail": {
            const row = this.model.auditRecords(this.state).find((r) => r.id === id);
            if (row) this.view.dialog("Detalhes da auditoria", window.PlanIT.renderAuditDetail(row, this.model), true);
            break;
          }
          case "clear-audit-filters":
            Object.assign(this.state, { auditActor: "", auditOperation: "", auditEntity: "", auditArea: "", auditDate: "", auditQuery: "", auditPage: 1 });
            this.render();
            break;
          case "audit-prev":
            this.state.auditPage = Math.max(1, this.state.auditPage - 1);
            this.render(".audit-table");
            break;
          case "audit-next":
            this.state.auditPage++;
            this.render(".audit-table");
            break;
          case "open-report":
            if (["overview", "tasks", "people", "calendar"].includes(this.state.route) &&
                !await this.requireResources(["tasks", "employees"])) break;
            this.openReport();
            break;
          case "report-task":
            this.openReport("task", id);
            break;
          case "report-employee":
            this.openReport("employee", id);
            break;
          case "refresh-report-execution":
            await this.refreshReportExecution(target);
            break;
          case "clear-device-filters":
            this.state.deviceEmployee = this.state.deviceConnection = "";
            this.render(".device-grid");
            break;
          case "consume-material":
            this.view.dialog("Registrar uso de material", this.dialogs.consumeMaterial(id, target.dataset.material));
            break;
          case "read-notifications":
            this.model.pendingAction = "Notificações marcadas como lidas";
            this.model.activityFor(this.state.role).forEach((a) => {
              a.read = true;
            });
            this.model.save();
            this.view.renderShell(this.state);
            this.view.popover("Notificações", this.dialogs.notifications(this.state.role), "notifications", false);
            break;
          case "go-tasks":
            this.navigate("tasks");
            break;
          case "go-calendar":
            this.navigate("calendar");
            break;
          case "go-requests":
            this.navigate("requests");
            break;
          case "go-material":
            this.navigate("materials", { query: id, materialTab: "catalog" });
            break;
          case "metric":
            this.navigate("tasks", { status: id, query: "", employee: "", priority: "", selected: new Set() });
            break;
          case "task-tab":
            this.state.status = id;
            this.state.page = 1;
            this.state.selected.clear();
            this.render(".table-panel");
            break;
          case "task-detail":
            this.openTask(id);
            break;
          case "new-task":
            this.view.dialog(
              "Nova tarefa",
              this.dialogs.newTask(),
              true,
              "Defina a atividade, o responsável e o prazo."
            );
            this.bindLaborEstimate();
            break;
          case "filter":
            this.state.filtersOpen = !this.state.filtersOpen;
            this.render();
            break;
          case "clear-filters":
            this.clearList();
            this.render();
            break;
          case "page-prev":
            this.state.page = Math.max(1, this.state.page - 1);
            this.render();
            break;
          case "page-next":
            this.state.page++;
            this.render();
            break;
          case "clear-selection":
            this.state.selected.clear();
            this.render();
            break;
          case "export-tasks":
            this.openReport();
            break;
          case "status": {
            if (!this.allowedTask(id)) throw new Error("Esta ação não está disponível neste perfil.");
            const targetStatus = target.dataset.status;
            if (targetStatus === "doing") {
              const currentTask = this.model.task(id);
              if (currentTask && currentTask.status === "deferred") {
                throw new Error("Tarefas adiadas não podem ser iniciadas diretamente. Aguarde o prazo ou reagende.");
              }
            }
            if (targetStatus === "paused") {
              this.view.dialog("Pausar tarefa", this.dialogs.pauseTask(id));
              break;
            }
            await this.model.changeStatus(id, target.dataset.status);
            this.render();
            this.openTask(id);
            this.notify(
              {
                doing: "Tarefa iniciada.",
                paused: "Tarefa pausada.",
                done: "Tarefa concluída.",
                accepted: "Tarefa aceita.",
                refused: "Tarefa recusada."
              }[target.dataset.status] || "Tarefa atualizada."
            );
            break;
          }
          case "reschedule":
            if (this.state.role !== "manager") throw new Error("O gestor é responsável por reagendar as tarefas.");
            this.view.dialog("Reagendar tarefa", this.dialogs.reschedule(id));
            this.bindLaborEstimate();
            break;
          case "new-request":
            if (id && (!this.allowedTask(id) || !this.model.canRequestMaterials(this.model.task(id)))) {
              throw new Error("Esta tarefa não está disponível para solicitar materiais.");
            }
            this.view.dialog(id ? "Solicitar materiais" : "Nova solicitação", this.dialogs.newRequest(id, this.state));
            break;
          case "request-detail":
            this.openRequest(id);
            break;
          case "receive-request":
            if (!this.model.requests(this.state.role).some((r) => r.id === id))
              throw new Error("O recebimento deve ser confirmado pelo funcionário.");
            this.model.confirmReceipt(id);
            this.render();
            this.openRequest(id);
            this.notify("Recebimento de materiais confirmado.");
            break;
          case "new-employee":
            this.photo = "";
            this.view.dialog("Cadastrar funcionário", this.dialogs.newEmployee(), true);
            this.bindLaborEstimate();
            this.generateEmployeePassword();
            break;
          case "generate-employee-password":
            this.generateEmployeePassword();
            break;
          case "toggle-employee-password": {
            const field = document.getElementById("employee-password");
            if (!field) break;
            const visible = field.type === "password";
            field.type = visible ? "text" : "password";
            target.textContent = visible ? "Ocultar senha" : "Mostrar senha";
            target.setAttribute("aria-pressed", String(visible));
            break;
          }
          case "employee-detail":
            if (this.model.employee(id)) {
              const action = window.PlanIT.reportUI.employeeButton(this.model, this.state, id);
              this.view.dialog("Perfil do funcionário", this.dialogs.employeeDetail(id, this.state) +
                (action ? '<div class="dialog-actions">' + action + '</div>' : ""), true);
              this.bindEmployeeRate(id);
            }
            break;
          case "employee-reset-password": {
            const employee = this.model.employee(id);
            if (!employee) throw new Error("Funcionário não encontrado.");
            const novaSenha = window.prompt(`Manutenção de TI - Informe a nova senha de acesso para ${employee.name} (${employee.email}):`, "Senha123");
            if (novaSenha && novaSenha.trim().length >= 6) {
              if (window.PlanIT.API) {
                window.PlanIT.API.post("/auth/reset-password", {
                  identifier: employee.email || employee.id,
                  newPassword: novaSenha.trim()
                })
                  .then(() => {
                    this.view.toast(`Senha de ${employee.name} redefinida com sucesso.`);
                  })
                  .catch((err) => {
                    alert("Erro ao redefinir senha: " + (err.message || "Falha no servidor."));
                  });
              } else {
                this.view.toast(`Senha de ${employee.name} redefinida.`);
              }
            } else if (novaSenha !== null) {
              alert("A senha deve ter no mínimo 6 caracteres.");
            }
            break;
          }
          case "employee-permissions": {
            const employee = this.model.employee(id);
            if (!employee?.active) throw new Error("Selecione um funcionário ativo.");
            let idFunc = employee.idFuncionario;
            if (!idFunc && typeof employee.id === "string" && employee.id.startsWith("FUN")) {
              idFunc = parseInt(employee.id.replace("FUN", ""), 10);
            }
            let backendPermissoes = [];
            if (window.PlanIT.API && idFunc) {
              try {
                backendPermissoes = await window.PlanIT.API.get(`/permissoes/funcionarios/${idFunc}`);
              } catch (err) {
                console.warn("Falha ao carregar permissões granulares:", err);
              }
            }
            this.view.dialog("Permissões de Acesso", this.dialogs.employeePermissions(id, backendPermissoes), true, employee.name);
            break;
          }
          case "toggle-backend-permission": {
            const isCurrentlyChecked = target.getAttribute("aria-checked") === "true";
            target.setAttribute("aria-checked", String(!isCurrentlyChecked));
            break;
          }
          case "save-employee-permissions": {
            const employee = this.model.employee(id);
            if (!employee) throw new Error("Funcionário não encontrado.");
            let idFunc = employee.idFuncionario;
            if (!idFunc && typeof employee.id === "string" && employee.id.startsWith("FUN")) {
              idFunc = parseInt(employee.id.replace("FUN", ""), 10);
            }
            const switches = Array.from(document.querySelectorAll(".permission-switch[data-permission-id]"));
            if (switches.length > 0 && window.PlanIT.API && idFunc) {
              const payload = switches.map((sw) => ({
                idPermissao: parseInt(sw.dataset.permissionId, 10),
                codigo: sw.dataset.permissionCode,
                concedida: sw.getAttribute("aria-checked") === "true"
              }));
              try {
                await window.PlanIT.API.put(`/permissoes/funcionarios/${idFunc}`, payload);
                this.view.toast(`Permissões de ${employee.name} salvas com sucesso.`);
                this.view.closeDialog();
              } catch (err) {
                alert("Erro ao salvar permissões: " + (err.message || "Erro no servidor."));
              }
            } else {
              this.view.toast("Permissões salvas.");
              this.view.closeDialog();
            }
            break;
          }
          case "employee-schedule-manage": {
            const employee = this.model.employee(id);
            if (!employee) throw new Error("Funcionário não encontrado.");
            let idFunc = employee.idFuncionario;
            if (!idFunc && typeof employee.id === "string" && employee.id.startsWith("FUN")) {
              idFunc = parseInt(employee.id.replace("FUN", ""), 10);
            }
            if (!idFunc) {
              this.notify("Funcionário sem identificador vinculado.");
              break;
            }
            let horarios = [], escala = [], salario = [], excecoes = [];
            if (window.PlanIT.API) {
              try {
                [horarios, escala, salario, excecoes] = await Promise.all([
                  window.PlanIT.API.get("/jornadas/horarios").catch(() => []),
                  window.PlanIT.API.get(`/jornadas/funcionarios/${idFunc}/escala-padrao`).catch(() => []),
                  window.PlanIT.API.get(`/jornadas/funcionarios/${idFunc}/salario`).catch(() => []),
                  window.PlanIT.API.get(`/jornadas/funcionarios/${idFunc}/excecoes`).catch(() => [])
                ]);
              } catch (err) {
                console.warn("Erro ao buscar dados de escala:", err);
              }
            }
            this.view.dialog(
              "Escala e Horários de Trabalho",
              this.dialogs.manageEmployeeSchedule(id, { idFunc, horarios, escala, salario, excecoes }),
              true,
              employee.name
            );
            break;
          }
          case "save-employee-weekly-schedule": {
            const employee = this.model.employee(id);
            let idFunc = employee?.idFuncionario;
            if (!idFunc && typeof id === "string" && id.startsWith("FUN")) {
              idFunc = parseInt(id.replace("FUN", ""), 10);
            }
            if (!idFunc || !window.PlanIT.API) {
              this.notify("Não foi possível identificar o colaborador.");
              break;
            }
            const selects = Array.from(document.querySelectorAll(".schedule-day-select"));
            const escalaPayload = selects
              .map((sel) => ({
                diaSemana: parseInt(sel.dataset.day, 10),
                idHorario: parseInt(sel.value, 10)
              }))
              .filter((item) => item.idHorario > 0);

            try {
              await window.PlanIT.API.post(`/jornadas/funcionarios/${idFunc}/escala-padrao`, escalaPayload);
              this.view.toast(`Escala semanal de ${employee?.name || "colaborador"} salva.`);
              this.view.closeDialog();
            } catch (err) {
              alert("Erro ao salvar escala semanal: " + (err.message || "Erro no servidor."));
            }
            break;
          }
          case "save-employee-salary": {
            const employee = this.model.employee(id);
            let idFunc = employee?.idFuncionario;
            if (!idFunc && typeof id === "string" && id.startsWith("FUN")) {
              idFunc = parseInt(id.replace("FUN", ""), 10);
            }
            const valInput = document.querySelector("#new-hourly-rate");
            const dateInput = document.querySelector("#rate-effective-date");
            const reasonInput = document.querySelector("#rate-reason");

            const valor = parseFloat(valInput?.value);
            if (!valor || valor <= 0) {
              alert("Informe um valor por hora válido.");
              break;
            }
            try {
              await window.PlanIT.API.post(`/jornadas/funcionarios/${idFunc}/salario`, {
                valor: valor,
                inicioVigencia: dateInput?.value || new Date().toISOString().slice(0, 10),
                motivo: reasonInput?.value || "Ajuste salarial"
              });
              this.view.toast(`Taxa horária atualizada para R$ ${valor.toFixed(2).replace(".", ",")}/h.`);
              this.view.closeDialog();
            } catch (err) {
              alert("Erro ao atualizar salário: " + (err.message || "Erro no servidor."));
            }
            break;
          }
          case "add-schedule-exception": {
            const employee = this.model.employee(id);
            let idFunc = employee?.idFuncionario;
            if (!idFunc && typeof id === "string" && id.startsWith("FUN")) {
              idFunc = parseInt(id.replace("FUN", ""), 10);
            }
            const dateInput = document.querySelector("#exception-date");
            const typeInput = document.querySelector("#exception-type");
            const reasonInput = document.querySelector("#exception-reason");

            if (!dateInput?.value) {
              alert("Informe a data da exceção.");
              break;
            }
            try {
              await window.PlanIT.API.post(`/jornadas/funcionarios/${idFunc}/excecoes`, {
                dataExcecao: dateInput.value,
                tipoExcecao: typeInput?.value || "FOLGA",
                motivo: reasonInput?.value || "Ausência justificada"
              });
              this.view.toast("Exceção de escala cadastrada.");
              this.view.closeDialog();
            } catch (err) {
              alert("Erro ao cadastrar exceção: " + (err.message || "Erro no servidor."));
            }
            break;
          }
          case "cancel-schedule-exception": {
            const excId = target.dataset.exceptionId;
            if (!excId || !window.PlanIT.API) break;
            try {
              await window.PlanIT.API.delete(`/jornadas/excecoes/${excId}?motivo=Cancelado+pelo+gestor`);
              this.view.toast("Exceção de escala cancelada.");
              this.view.closeDialog();
            } catch (err) {
              alert("Erro ao cancelar exceção: " + (err.message || "Erro no servidor."));
            }
            break;
          }
          case "add-overtime": {
            const employee = this.model.employee(id);
            let idFunc = employee?.idFuncionario;
            if (!idFunc && typeof id === "string" && id.startsWith("FUN")) {
              idFunc = parseInt(id.replace("FUN", ""), 10);
            }
            const dateInput = document.querySelector("#overtime-date");
            const minInput = document.querySelector("#overtime-minutes");
            const pctInput = document.querySelector("#overtime-percentage");
            const reasonInput = document.querySelector("#overtime-reason");

            const minutos = parseInt(minInput?.value, 10);
            if (!minutos || minutos <= 0) {
              alert("Informe os minutos de hora extra.");
              break;
            }
            try {
              await window.PlanIT.API.post(`/jornadas/funcionarios/${idFunc}/horas-extras`, {
                data: dateInput?.value || new Date().toISOString().slice(0, 10),
                minutos: minutos,
                adicionalPercentual: parseFloat(pctInput?.value || 50),
                motivo: reasonInput?.value || "Demanda operacional"
              });
              this.view.toast(`Lançadas ${minutos} minutos de hora extra.`);
              this.view.closeDialog();
            } catch (err) {
              alert("Erro ao lançar hora extra: " + (err.message || "Erro no servidor."));
            }
            break;
          }
          case "toggle-permission": {
            const key = target.dataset.permission;
            const employee = this.model.employee(id);
            if (!employee?.active || !Object.hasOwn(employeePermissions, key)) throw new Error("Permissão indisponível.");
            const previous = this.model.employeePermission(employee, key);
            const enabled = !previous;
            const label = employeePermissions[key].label;
            const restore = () => target.setAttribute("aria-checked", String(previous));
            target.setAttribute("aria-checked", String(enabled));
            this.confirm(
              () => {
                try {
                  this.model.setEmployeePermission(id, key, enabled);
                } catch (error) {
                  restore();
                  throw error;
                }
                this.notify(enabled ? "Permissão liberada." : "Permissão revogada.");
              },
              enabled ? "Liberar permissão?" : "Revogar permissão?",
              `${enabled ? "Liberar" : "Remover"} a permissão “${label}” para ${employee.name}?`,
              restore
            );
            break;
          }
          case "deactivate-confirm":
            this.view.dialog(
              "Desativar funcionário",
              `<p class="dialog-description">O cadastro de <strong>${e(this.model.employee(id)?.name)}</strong> será desativado. O histórico de tarefas será preservado. Tarefas abertas precisam ser resolvidas antes.</p><div class="dialog-actions">${button("Cancelar", "close-dialog")}${button("Desativar", "deactivate", id, "button-danger")}</div>`
            );
            break;
          case "deactivate":
            await this.model.deactivateEmployee(id);
            this.view.closeDialog();
            this.render();
            this.notify("Funcionário desativado. Histórico preservado.");
            break;
          case "material-tab":
            this.state.materialTab = id;
            this.state.query = "";
            this.render(".material-grid, .panel");
            break;
          case "requests-tab":
            this.state.requestTab = id;
            this.render(".table-panel, .panel");
            break;
          case "new-general-request":
            this.view.dialog("Nova Solicitação Geral", this.dialogs.newGeneralRequest());
            break;
          case "view-general-request": {
            const sol = await this.model.getGeneralRequest(id);
            this.view.dialog("Detalhes da Solicitação", this.dialogs.generalRequestDetail(sol, this.state));
            break;
          }
          case "complete-general-request":
            await this.model.completeGeneralRequest(id);
            this.view.closeDialog();
            this.render();
            this.notify("Solicitação marcada como concluída.");
            break;
          case "edit-material":
            this.view.dialog("Editar material", this.dialogs.editMaterial(id));
            break;
          case "new-event":
            this.view.dialog("Novo compromisso", this.dialogs.eventForm("", this.state.calendarAnchor));
            break;
          case "edit-event":
            this.view.dialog("Editar compromisso", this.dialogs.eventForm(id));
            break;
          case "event-detail":
            this.view.dialog("Compromisso", this.dialogs.eventDetail(id, this.state));
            break;
          case "calendar-mode":
            this.state.calendarMode = id;
            this.render(".calendar-panel, .panel");
            break;
          case "calendar-span":
            this.state.calendarSpan = id;
            this.render(".calendar-panel, .panel");
            break;
          case "new-material":
            if (this.state.role === "employee") throw new Error("O cadastro de materiais é feito pelo gestor.");
            this.view.dialog("Novo material", this.dialogs.newMaterial());
            break;
          case "new-remessa":
            if (this.state.role !== "manager") throw new Error("Somente o gestor pode lançar remessas.");
            this.view.dialog("Lançar Remessa NF-e", this.dialogs.newRemessa());
            break;
          case "view-remessas": {
            const remessas = await this.model.listRemessas();
            this.view.dialog("Histórico de Remessas NF-e", this.dialogs.listRemessas(remessas));
            break;
          }
          case "pause-task-dialog":
            this.view.dialog("Pausar tarefa", this.dialogs.pauseTask(id));
            break;
          case "view-schedule": {
            try {
              let idFunc = this.model.authenticatedEmployee?.idFuncionario ||
                           this.model.previewEmployee()?.idFuncionario ||
                           this.model.previewEmployee()?.id;
              if (idFunc && typeof idFunc === "string" && idFunc.startsWith("FUN")) {
                idFunc = parseInt(idFunc.replace("FUN", ""), 10);
              }
              if (!idFunc) {
                this.notify("Nenhum funcionário vinculado para exibir a escala.");
                break;
              }
              const scheduleRes = await window.PlanIT.API.get(`/jornadas/funcionarios/${idFunc}/resumo`);
              this.view.dialog("Minha Escala de Trabalho", this.dialogs.viewSchedule(scheduleRes));
            } catch (err) {
              this.notify("Não foi possível carregar a escala.");
            }
            break;
          }
          case "assign-device":
            this.view.dialog("Vincular dispositivo", this.dialogs.assignDevice(id));
            break;
          case "calendar-day":
            this.state.calendarAnchor = id;
            this.state.calendarMonth = id;
            this.render();
            break;
          case "month-prev":
            this.moveMonth(-1);
            break;
          case "month-next":
            this.moveMonth(1);
            break;
          case "day-prev":
            this.state.calendarAnchor = offsetDate(this.state.calendarAnchor, -1);
            this.render();
            break;
          case "day-next":
            this.state.calendarAnchor = offsetDate(this.state.calendarAnchor, 1);
            this.render();
            break;
          case "calendar-today":
            this.state.calendarAnchor = this.state.calendarMonth = this.model.today;
            this.render();
            break;
        }
      } catch (error) {
        this.view.toast(error.message || "Não foi possível concluir a ação.", true);
      }
    }
  }
  Object.assign(window.PlanIT, { DashboardController });
})();
