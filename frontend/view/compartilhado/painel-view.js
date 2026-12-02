(function () {
  "use strict";
  const { icon, taskStatuses, offsetDate } = window.PlanIT;
  const e = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
    );
  const displayDate = (value) =>
    value.replace(
      /(^|[\s-])(\p{L}+)/gu,
      (all, sep, word) =>
        sep + (["de", "do", "da"].includes(word) ? word : word[0].toLocaleUpperCase("pt-BR") + word.slice(1))
    );
  const initials = (name) =>
    String(name)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((n) => n[0])
      .filter((n, i, a) => i === 0 || i === a.length - 1)
      .join("")
      .toUpperCase();
  const shortDate = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" });
  const longDate = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
  const dateTime = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo"
  });
  const date = (iso, long = false) => {
    const day = new Date(iso + "T12:00:00");
    if (!Number.isFinite(day.getTime())) return "Não informado";
    return displayDate((long ? longDate : shortDate).format(day));
  };
  const datetime = (value) => {
    const instant = new Date(value);
    if (!value || !Number.isFinite(instant.getTime())) return "Não informado";
    return displayDate(dateTime.format(instant));
  };
  const avatar = (person, size = "") =>
    `<span class="avatar ${e(person?.color || "sand")} ${e(size)}" aria-hidden="true">${person?.photo && /^data:image\/(png|jpeg|webp);base64,/.test(person.photo) ? `<img src="${e(person.photo)}" alt="">` : e(initials(person?.name || "Não vinculado"))}</span>`;
  const badge = (label, color = "neutral") => `<span class="badge-status ${e(color)}">${e(label)}</span>`;
  const statusBadge = (value) =>
    `<span class="badge-status ${e(taskStatuses[value]?.className || "neutral")}">${icon({ pending: "clock", accepted: "check", doing: "play", paused: "pause", deferred: "calendar", refused: "close", done: "check" }[value] || "clock")}${e(taskStatuses[value]?.label || value)}</span>`;
  const requestBadge = (value) =>
    ({
      pending: badge("Aguardando", "yellow"),
      delivery: badge("Confirmar recebimento", "blue"),
      partial: badge("Atendida parcialmente", "orange"),
      received: badge("Recebida", "green")
    })[value];
  const priority = (value) =>
    `<span class="priority ${e(value)}">${icon(value === "high" ? "alert" : value === "low" ? "check" : "clock")}${e({ high: "Alta", normal: "Normal", low: "Baixa" }[value])}</span>`;
  const button = (text, action, id = "", cls = "", iconName = "") =>
    `<button class="button ${cls}" type="button" data-action="${e(action)}"${id ? ` data-id="${e(id)}"` : ""}>${iconName ? icon(iconName) : ""}${e(text)}</button>`;
  const empty = (title, description, name = "tasks") =>
    `<div class="empty-state">${icon(name)}<h3>${e(title)}</h3><p>${e(description)}</p></div>`;
  const chartFill = (percent) =>
    `<svg class="chart-fill" aria-hidden="true"><rect width="${percent}%" height="100%" /></svg>`;
  const routeConfig = {
    overview: { label: "Visão geral", icon: "overview", roles: ["manager", "employee"] },
    tasks: { label: "Tarefas", icon: "tasks", roles: ["manager", "employee"], permission: "tasks" },
    calendar: { label: "Cronograma", icon: "calendar", roles: ["manager", "employee"], permission: "calendar" },
    people: { label: "Funcionários", icon: "people", roles: ["manager"] },
    materials: { label: "Materiais", icon: "materials", roles: ["manager", "employee"], permission: "materials" },
    requests: { label: "Solicitações", icon: "requests", roles: ["manager", "employee"], permission: "requests" },
    audit: { label: "Auditoria", icon: "clock", roles: ["manager"] },
    devices: { label: "Dispositivos", icon: "devices", roles: ["manager"] },
    settings: { label: "Preferências", icon: "settings", roles: ["manager", "employee"] }
  };

  const files = {
    overview: "../painel/painel.html",
    tasks: "../tarefas/tarefas.html",
    calendar: "../cronograma/cronograma.html",
    people: "../funcionarios/funcionarios.html",
    materials: "../materiais/materiais.html",
    requests: "../solicitacoes/solicitacoes.html",
    devices: "../dispositivos/dispositivos.html",
    audit: "../registros/registros.html",
    settings: "../preferencias/preferencias.html"
  };
  Object.entries(routeConfig).forEach(([key, value]) => {
    value.path = files[key];
  });
  const canOpenDashboardRoute = (model, role, route) => {
    const config = Object.hasOwn(routeConfig, route) && routeConfig[route];
    return Boolean(config?.roles.includes(role) && (!config.permission || model.canUse(role, config.permission)));
  };

  class DashboardView {
    constructor(model) {
      this.model = model;
      this.heading = document.querySelector("#page-heading");
      this.content = document.querySelector("#workspace-content");
      this.dialogElement = document.querySelector("#workspace-dialog");
      this.chartHistory = new Map();
    }
    resourcesReady(names) {
      return !this.model.resources || names.every((name) => this.model.resources[name]?.ready);
    }
    resourceFeedback(names, retryAction = "retry-resources", shape = "table") {
      if (this.resourcesReady(names)) return "";
      const failed = names.filter((name) => this.model.resources[name]?.error);
      if (failed.length) {
        const errors = failed.map((name) => this.model.resources[name].error);
        const error = errors.find((item) => item.code === "connection" || item.code === "timeout");
        const message = error?.message || "Não foi possível carregar estas informações.";
        return `<div class="panel resource-feedback"><p role="alert">${e(message)}</p>${button("Tentar novamente", retryAction, failed.join(","))}</div>`;
      }
      const skeletonLine = '<span class="resource-skeleton-line"></span>';
      const lines = shape === "table" ? skeletonLine.repeat(20) : shape === "cards"
        ? `<div class="resource-skeleton-item">${skeletonLine.repeat(2)}</div>`.repeat(3)
        : skeletonLine.repeat(2);
      return `<div class="panel resource-feedback resource-skeleton resource-skeleton-${shape}" role="status"><span class="visually-hidden">Carregando informações…</span><div aria-hidden="true">${lines}</div></div>`;
    }
    resourceSection(names, render, shape) {
      try {
        return this.resourceFeedback(names, "retry-resources", shape) || render();
      } catch (error) {
        console.error("Falha ao renderizar componente do PlanIT:", error);
        return '<div class="panel resource-feedback"><p role="alert">Não foi possível exibir estas informações.</p><button type="button" class="button" data-action="retry-render">Recarregar página</button></div>';
      }
    }
    renderShell(state) {
      const nav = Object.entries(routeConfig).filter(
        ([id]) => id !== "settings" && canOpenDashboardRoute(this.model, state.role, id)
      );
      const navigationHtml = nav
        .map(
          ([id, config]) =>
            `<a class="rail-link" href="${config.path}" data-route="${id}" aria-label="${e(config.label)}"${state.route === id ? ' aria-current="page"' : ""}>${icon(config.icon)}<span class="nav-tooltip">${e(config.label)}</span></a>`
        )
        .join("");
      if (this.navigationHtml !== navigationHtml) {
        document.querySelector("#rail-nav").innerHTML = navigationHtml;
        document.querySelector("#rail-bottom").innerHTML =
        `<a class="rail-link" href="${routeConfig.settings.path}" data-route="settings" aria-label="Preferências"${state.route === "settings" ? ' aria-current="page"' : ""}>${icon("settings")}<span class="nav-tooltip">Preferências</span></a><button type="button" class="rail-link logout-link" data-action="logout" aria-label="Sair do painel">${icon("logout")}<span class="nav-tooltip">Sair</span></button>`;
        this.navigationHtml = navigationHtml;
      }
      document.querySelector("#top-nav").innerHTML =
        `<span class="topbar-date">${e(displayDate(new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" }).format(new Date())))}</span>`;
      const profile = this.model.profile(state.role);
      const profileName = profile?.name || "Usuário";
      const company = this.model.data.company?.name || "Soldmec";
      const identity = document.querySelector(".workspace-identity > span:last-child");
      if (identity) identity.textContent = company;
      const footer = document.querySelector(".workspace-footer > span:first-child");
      if (footer) footer.textContent = "PlanIT · " + company;
      const profileJob = profile?.job || (state.role === "manager" ? "Gestor" : "Funcionário");
      document.querySelector("#profile-button").setAttribute("aria-label", `${profileName} ${profileJob}`);
      document.querySelector("#profile-button").innerHTML =
        `${avatar(profile)}<span class="profile-copy"><strong>${e(profileName)}</strong><small>${e(profileJob)}</small></span>${icon("chevron")}`;
      document.querySelector("#profile-menu").innerHTML =
        `<button type="button" data-action="my-profile">${icon("people")}Meu perfil</button><button type="button" data-route="settings">${icon("settings")}Preferências</button><button type="button" class="logout-link" data-action="logout">${icon("logout")}Sair</button>`;
      const dot = document.querySelector("#notification-dot");
      try {
        dot.hidden = !this.model.activityFor(state.role).some((a) => !a.read);
      } catch (error) {
        dot.hidden = true;
        console.error("Falha ao consultar as notificações:", error);
      }
    }
    render(state, animate = false, resources = []) {
      const focused = document.activeElement;
      const focusId = focused?.id;
      const focusAction =
        typeof animate === "string" && focused?.dataset.action
          ? { action: focused.dataset.action, id: focused.dataset.id }
          : null;
      const selection = focused?.tagName === "INPUT" && focused.type === "search" ? focused.selectionStart : null;
      this.renderShell(state);
      document.title = `${routeConfig[state.route].label} · PlanIT`;
      const profile = this.model.profile(state.role);
      const profileName = profile?.name || "Usuário";
      const hour = Number(
        new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(
          new Date()
        )
      );
      const title =
        state.route === "overview"
          ? "Visão geral"
          : state.route === "tasks" && state.role === "employee"
            ? "Minhas tarefas"
            : routeConfig[state.route].label;
      const subtitles = {
        overview: `${hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite"}, ${(profileName || "Usuário").split(" ")[0]}. Veja como estão as tarefas hoje.`,
        tasks: "Confira prazos, responsáveis e o andamento das tarefas.",
        calendar: "Tarefas e compromissos da equipe.",
        people: "Consulte a equipe e os dados de cada funcionário.",
        materials:
          state.role === "employee"
            ? "Seus recebimentos e o estoque disponível na empresa."
            : "Consulte e atualize o estoque da empresa.",
        requests: "Consulte as solicitações de materiais.",
        devices: "Gerencie os dispositivos vinculados à equipe.",
        audit: "Histórico de ações e acessos registrados.",
        settings: "Seu perfil e as configurações do painel.",
        logout: "Confirme para voltar ao login."
      };
      let actions = "";
      const ready = this.resourcesReady(resources);
      if (["overview", "tasks"].includes(state.route) && this.model.canUse(state.role, "tasks"))
        actions += `<select class="period-select" id="period-select" aria-label="Período"><option value="today"${state.period === "today" ? " selected" : ""}>Hoje</option><option value="week"${state.period === "week" ? " selected" : ""}>Esta semana</option><option value="month"${state.period === "month" ? " selected" : ""}>Este mês</option>${state.route === "tasks" ? `<option value="last-week"${state.period === "last-week" ? " selected" : ""}>Semana passada</option><option value="last-month"${state.period === "last-month" ? " selected" : ""}>Mês anterior</option><option value="custom"${state.period === "custom" ? " selected" : ""}>Escolher datas</option>` : ""}<option value="all"${state.period === "all" ? " selected" : ""}>Todo o período</option></select>`;
      if (state.role === "manager" && ["overview", "tasks", "calendar"].includes(state.route))
        actions += button("Nova tarefa", "new-task", "", "button-dark", "plus");
      if (state.role === "manager" && state.route === "calendar")
        actions += button("Novo compromisso", "new-event", "", "", "calendar");
      else if (state.route === "people")
        actions += button("Novo funcionário", "new-employee", "", "button-dark", "plus");
      else if (state.route === "materials" && state.role !== "employee")
        actions += button("Novo material", "new-material", "", "button-dark", "plus");
      else if (state.route === "overview" && state.role === "employee" && this.model.canUse(state.role, "tasks"))
        actions += button("Minhas tarefas", "go-tasks", "", "button-dark", "tasks");

      if (ready || state.route === "overview") actions += this.reportAction?.(state) || "";
      this.heading.innerHTML = `<div class="page-heading"><div><h1>${e(title)}</h1><p>${e(subtitles[state.route])}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ""}</div>`;
      const groups = state.route === "people" ? ["employees"]
        : ["overview", "settings"].includes(state.route) ? [] : resources;
      const cards = ["people", "materials", "devices"].includes(state.route);
      const cost = this.resourcesReady(["tasks", "employees"]) && ["overview", "tasks", "calendar"].includes(state.route)
        ? this.resourceSection([], () => this.reportCostPanel?.(state) || "") : "";
      this.content.innerHTML = cost + this.resourceSection(groups, () => this[state.route](state), cards ? "cards" : "table");
      this.updateTimers();
      if (animate && ready) this.animateContent(animate);
      this.animateCharts();
      if (focusId || focusAction) {
        const target = focusId
          ? document.getElementById(focusId)
          : Array.from(this.content.querySelectorAll("[data-action]")).find(
              (node) => node.dataset.action === focusAction.action && node.dataset.id === focusAction.id
            );
        if (target) {
          target.focus({ preventScroll: true });
          if (selection !== null) target.setSelectionRange(selection, selection);
        }
      }
    }
    animateContent(target) {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const element = target === true ? this.content : this.content.querySelector(target);
      element?.animate(
        [
          { opacity: 0.35, transform: "translateY(6px)" },
          { opacity: 1, transform: "translateY(0)" }
        ],
        { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" }
      );
    }
    animateCharts() {
      this.chartObserver?.disconnect();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.IntersectionObserver) return;
      const selectors = [".task-donut", ".productivity-list", ".chart-plot"];
      const charts = this.content.querySelectorAll(selectors.join(","));
      if (!charts.length) return;
      this.chartObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach(({ target, isIntersecting }) => {
            if (!isIntersecting) return;
            this.chartObserver.unobserve(target);
            const key = selectors.find((selector) => target.matches(selector));
            const signature = target.outerHTML;
            if (this.chartHistory.get(key) === signature) return;
            this.chartHistory.set(key, signature);
            const options = { duration: 650, easing: "cubic-bezier(.22,.68,.2,1)", fill: "backwards" };
            if (key === ".task-donut") {
              target.animate(
                [
                  { opacity: 0, transform: "scale(.94) rotate(-12deg)" },
                  { opacity: 1, transform: "scale(1) rotate(0)" }
                ],
                options
              );
            } else {
              const vertical = key === ".chart-plot";
              target
                .querySelectorAll(vertical ? ".bar-stack > svg" : ".productivity-track .chart-fill")
                .forEach((bar, index) => {
                  bar.animate(
                    [
                      { transform: vertical ? "scaleY(0)" : "scaleX(0)" },
                      { transform: vertical ? "scaleY(1)" : "scaleX(1)" }
                    ],
                    { ...options, delay: Math.min(index * 35, 210) }
                  );
                });
            }
          });
        },
        { root: document.querySelector("#workspace"), threshold: 0.12 }
      );
      charts.forEach((chart) => this.chartObserver.observe(chart));
    }
    popover(title, body, kind, toggle = true) {
      const el = document.querySelector("#header-popover");
      if (el.matches(":popover-open") && el.dataset.kind === kind && toggle) {
        this.closePopover();
        return;
      }
      this.closePopover();
      el.dataset.kind = kind;
      document.querySelector("#popover-title").textContent = title;
      document.querySelector("#popover-body").innerHTML = body;
      el.showPopover();
      document
        .querySelector(`[data-action="${kind === "search" ? "search" : "notifications"}"]`)
        ?.setAttribute("aria-expanded", "true");
    }
    closePopover() {
      const el = document.querySelector("#header-popover");
      if (el.matches(":popover-open")) el.hidePopover();
      document
        .querySelectorAll('[aria-controls="header-popover"]')
        .forEach((b) => b.setAttribute("aria-expanded", "false"));
    }
    confirm(title, description) {
      const el = document.querySelector("#confirm-dialog");
      document.querySelector("#confirm-title").textContent = title;
      document.querySelector("#confirm-description").textContent = description;
      el.showModal();
      el.querySelector('[data-action="cancel-confirm"]').focus();
    }
    updateTimers() {
      document.querySelectorAll("[data-task-timer]").forEach((el) => {
        const task = this.model.task(el.dataset.taskTimer);
        if (!task) return;
        const seconds = Math.floor(this.model.elapsed(task) / 1000);
        const elapsed = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
          .map((n) => String(n).padStart(2, "0"))
          .join(":");
        if (el.textContent !== elapsed) el.textContent = elapsed;

        const pauseEl = el.parentElement?.querySelector("[data-task-paused]");
        if (pauseEl) {
          const pausedMs = Number(task.pausedMs) || 0;
          if (pausedMs > 0) {
            const pSec = Math.floor(pausedMs / 1000);
            const pFormatted = [Math.floor(pSec / 3600), Math.floor(pSec / 60) % 60, pSec % 60]
              .map((n) => String(n).padStart(2, "0"))
              .join(":");
            const label = `(Pausa: ${pFormatted})`;
            if (pauseEl.textContent !== label) pauseEl.textContent = label;
            pauseEl.style.display = "inline";
          } else {
            pauseEl.style.display = "none";
          }
        }
      });
    }
    dialog(title, body, wide = false, subtitle = "") {
      this.closePopover();
      if (this.dialogElement.open) this.dialogElement.close();
      document.querySelector("#workspace-dialog-title").textContent = title;
      const description = document.querySelector("#workspace-dialog-subtitle");
      description.textContent = subtitle;
      description.hidden = !subtitle;
      document.querySelector("#workspace-dialog-body").innerHTML = body;
      this.dialogElement.classList.toggle("wide", wide);
      this.dialogElement.showModal();
      this.dialogElement.scrollTop = 0;
      this.updateTimers();
      this.dialogElement
        .querySelectorAll('[data-phone-mask="br"]')
        .forEach((field) => window.PlanIT.FormView.prototype.bindPhoneMask(field));
    }
    closeDialog() {
      this.dialogElement.close();
    }
    showDialogError(message) {
      let el = this.dialogElement.querySelector(".dialog-error");
      if (!el) {
        el = document.createElement("p");
        el.className = "dialog-error";
        el.setAttribute("role", "alert");
        this.dialogElement.querySelector("form")?.append(el);
      }
      el.textContent = message;
    }
    toast(message, error = false) {
      clearTimeout(this.toastTimer);
      document.querySelector("#toast-region").innerHTML =
        `<div class="app-toast ${error ? "error" : ""}">${icon(error ? "alert" : "check")}<span>${e(message)}</span></div>`;
      this.toastTimer = setTimeout(function () {
        document.querySelector("#toast-region").innerHTML = "";
      }, 4500);
    }
    closeMenu() {
      document.body.classList.remove("sidebar-open");
      document.querySelector("#rail-backdrop").hidden = true;
      document.querySelector(".mobile-menu").setAttribute("aria-expanded", "false");
      document.querySelector("#app-rail").inert = matchMedia("(max-width: 850px)").matches;
    }
  }
  Object.assign(window.PlanIT, {
    canOpenDashboardRoute,
    DashboardView,
    dashboardRoutes: routeConfig,
    dashboardUI: {
      e,
      icon,
      avatar,
      date,
      datetime,
      displayDate,
      badge,
      statusBadge,
      requestBadge,
      priority,
      button,
      empty,
      chartFill
    }
  });
})();
