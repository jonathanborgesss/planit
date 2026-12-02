(function () {
  "use strict";
  window.PlanIT = window.PlanIT || {};
  const { emailError } = window.PlanIT;

  class AuthModel {
    clearLegacyEmail() {
      try {
        localStorage.removeItem("kivo.rememberedEmail");
      } catch {
        /* Armazenamento opcional. */
      }
    }

    validate({ email, password }) {
      const errors = {};
      const invalidEmail = emailError(email);
      if (invalidEmail) errors.email = invalidEmail;
      if (!password) errors.password = "Informe sua senha.";
      return errors;
    }

    async authenticate(credentials) {
      const payload = {
        username: credentials.email.trim(),
        password: credentials.password
      };

      const result = await window.PlanIT.API.post("/auth/authenticate", payload);

      if (result && result.token) {
        sessionStorage.setItem("soldmec.token", result.token);
        sessionStorage.setItem("soldmec.user", JSON.stringify(result));
        localStorage.setItem("soldmec.token", result.token);

        const roleUpper = String(result.role || "").toUpperCase();
        const isManagerOrAdmin = roleUpper.includes("ADMIN") || roleUpper.includes("GESTOR") || roleUpper === "MANAGER";
        const roleToSet = isManagerOrAdmin ? "manager" : "employee";
        sessionStorage.setItem("kivo.demo.role", roleToSet);

        try {
          const workspace = new window.PlanIT.DashboardModel();
          workspace.setActor(roleToSet, {
            id: result.username,
            name: result.personName || result.username
          });
          workspace.addAudit("Acessos", `Login autenticado com sucesso: ${result.username}`);
          workspace.save();
        } catch {
          /* Workspace opcional */
        }

        return { status: "authenticated", user: result };
      }

      throw new Error("Não foi possível autenticar o usuário.");
    }

    async offerPasswordSaving({ email, password, rememberPassword }) {
      if (!rememberPassword || !globalThis.PasswordCredential || !navigator.credentials?.store) return;
      try {
        await navigator.credentials.store(new PasswordCredential({ id: email, password }));
      } catch {
        /* A recusa do navegador não impede o login. */
      }
    }
  }

  Object.assign(window.PlanIT, { AuthModel });
})();
