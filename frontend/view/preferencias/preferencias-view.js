(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  Object.assign(window.PlanIT.DashboardView.prototype, {
    settings(state) {
      const profile = this.model.profile(state.role);
      const profileContent = this.resourceSection(state.role === "manager" ? ["profile"] : [], () =>
        `<div class="preferences-profile">${avatar(profile, "avatar-lg")}<div><strong>${e(profile.name)}</strong><span>${e(profile.job)}</span></div>${button("Editar perfil", "my-profile", "", "", "edit")}</div>`, "card");
      return `<section class="panel settings-panel"><div class="settings-section"><h2>${icon("people")}Meu perfil</h2>${profileContent}</div><div class="settings-section"><h2>${icon("sun")}Aparência</h2><p>Escolha como deseja visualizar o painel.</p><div class="theme-options" role="group" aria-label="Tema da interface">${[
        ["light", "Tema claro", "sun"],
        ["dark", "Tema escuro", "moon"]
      ]
        .map(
          ([value, label, name]) =>
            `<button type="button" class="theme-option ${state.theme === value ? "active" : ""}" data-action="set-theme" data-id="${value}" aria-pressed="${state.theme === value}"><span class="theme-preview ${value}"><i></i><i></i><i></i></span><span class="theme-caption">${icon(name)}<span>${label}</span><span class="theme-check" aria-hidden="true">${state.theme === value ? icon("check") : ""}</span></span></button>`
        )
        .join(
          ""
        )}</div></div></section>`;
    }
  });
})();
