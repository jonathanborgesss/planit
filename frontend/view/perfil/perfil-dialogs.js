(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  const { input, actions } = window.PlanIT.dialogUI;
  Object.assign(window.PlanIT.DashboardDialogs.prototype, {
    myProfile(state) {
      const p = this.model.profile(state.role);
      return `<div class="profile-edit-heading">${avatar(p, "avatar-xl")}<div><strong>${e(p.name)}</strong><p>${badge(p.job, "blue")}<span class="muted">${e(p.department || "Soldmec")}</span></p></div></div><form data-form="profile"><div class="dialog-fields"><div class="full-width">${input("profile-name", "name", "Nome completo", "text", p.name, 'maxlength="100" autocomplete="name" required')}</div>${input("profile-email", "email", "E-mail", "email", p.email || "", 'maxlength="254" autocomplete="email" required')}${input("profile-phone", "phone", "Telefone", "tel", p.phone || "", 'data-phone-mask="br" maxlength="15" inputmode="numeric" placeholder="(11) 99999-9999"')}<div class="full-width"><label for="employee-photo">Foto do perfil (opcional)</label><input type="file" class="form-control" id="employee-photo" accept="image/png,image/jpeg,image/webp"><p class="form-helper">PNG, JPG ou WebP, até 1 MB.</p><div id="photo-preview"></div></div></div>${actions("Revisar alterações")}</form>`;
    }
  });
})();
