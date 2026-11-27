(function () {
  "use strict";
  const { dashboardRoutes, offsetDate } = window.PlanIT;
  const { e, button } = window.PlanIT.dashboardUI;
  Object.assign(window.PlanIT.DashboardController.prototype, {
    loadPhoto(input) {
      const file = input.files?.[0];
      const base = input.closest('[data-form="profile"]') ? this.model.profile(this.state.role).photo || "" : "";
      this.photo = base;
      const preview = document.querySelector("#photo-preview");
      if (preview) preview.innerHTML = "";
      if (!file) return;
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 1024 * 1024) {
        input.value = "";
        this.view.showDialogError("Use uma imagem PNG, JPG ou WebP de até 1 MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (!input.isConnected || input.files?.[0] !== file) return;
        this.photo = String(reader.result);
        const el = document.querySelector("#photo-preview");
        if (el) el.innerHTML = dashboardUI.avatar({ name: "Novo funcionário", photo: this.photo }, "avatar-lg");
      };
      reader.onerror = () => this.view.showDialogError("Não foi possível abrir esta imagem.");
      reader.readAsDataURL(file);
    }
  });
})();
