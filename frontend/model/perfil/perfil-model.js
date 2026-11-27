(function () {
  "use strict";
  const { taskStatuses: statuses, offsetDate, todayISO, isISODate } = window.PlanIT;
  const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");
  Object.assign(window.PlanIT.DashboardModel.prototype, {
    async updateProfile(role, data) {
      const p = role === "employee" ? this.previewEmployee() : this.data.manager;
      if (!p || (role === "employee" && !p.active)) throw new Error("Perfil indisponível.");
      if (!data.name?.trim() || window.PlanIT.emailError(data.email))
        throw new Error("Informe seu nome e um e-mail válido.");
      const digits = (data.phone || "").replace(/\D/g, "");
      if (digits && !/^[1-9]{2}[2-9]\d{7,8}$/.test(digits)) throw new Error("Informe um telefone com DDD.");
      if (
        [...this.data.employees, this.data.manager].some(
          (person) => person.id !== p.id && person.email.toLowerCase() === data.email.trim().toLowerCase()
        )
      )
        throw new Error("Este e-mail já está em uso.");

      // Sincronizar com o backend SQL Server se for gestor/dono
      if (role !== "employee" && window.PlanIT.API) {
        try {
          const res = await window.PlanIT.API.put("/profile", {
            name: data.name.trim(),
            email: data.email.trim(),
            phone: data.phone || "",
            companyName: this.data.company?.name || ""
          });
          if (res) {
            if (res.companyName) {
              if (!this.data.company) this.data.company = {};
              this.data.company.name = res.companyName;
            }
            if (res.name) data.name = res.name;
            if (res.email) data.email = res.email;
            if (res.phone) data.phone = res.phone;
          }
        } catch (err) {
          console.warn("Erro ao atualizar perfil no backend SQL Server:", err);
          throw new Error(err.message || "Erro ao atualizar perfil no servidor SQL Server.");
        }
      }

      Object.assign(p, {
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone || "",
        photo: data.photo ?? p.photo
      });
      this.log(`Perfil atualizado: ${p.name}.`, "people");
      this.save();
    },
    saveTheme(value) {
      if (!["light", "dark"].includes(value)) throw new Error("Escolha um tema válido.");
      if (window.PlanIT.API) {
        window.PlanIT.API.put("/profile", { theme: value }).catch(() => {});
      }
      try {
        window.PlanIT.WorkspaceStore.saveTheme(value);
        return true;
      } catch {
        return false;
      }
    }
  });
})();
