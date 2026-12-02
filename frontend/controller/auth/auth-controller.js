(function () {
  "use strict";
  window.PlanIT = window.PlanIT || {};
  class AuthController {
    constructor(model, view) {
      this.model = model;
      this.view = view;
      this.submitting = false;
    }

    init() {
      this.model.clearLegacyEmail();
      this.view.bindInteractions();
      this.view.bindSubmit((credentials) => this.login(credentials));
    }

    async login(credentials) {
      if (this.submitting) return;
      const errors = this.model.validate(credentials);
      this.view.showErrors(errors);
      if (Object.keys(errors).length) return;
      this.submitting = true;
      this.view.setLoading(true);
      try {
        const result = await this.model.authenticate(credentials);
        if (result && result.status === "authenticated") {
          await this.model.offerPasswordSaving(credentials);
          window.location.href = "../painel/painel.html";
        } else {
          this.view.showFeedback("Não foi possível entrar. Confira seus dados e tente novamente.");
        }
      } catch (error) {
        this.view.showFeedback(error.message || "Não foi possível entrar agora. Tente novamente em instantes.");
      } finally {
        this.view.clearPassword();
        this.view.setLoading(false);
        this.submitting = false;
      }
    }
  }

  Object.assign(window.PlanIT, { AuthController });
})();
