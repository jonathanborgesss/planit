(function () {
  "use strict";
  window.PlanIT = window.PlanIT || {};
  class AccessController {
    constructor(model, view) {
      this.model = model;
      this.view = view;
      this.submitting = false;
    }

    init() {
      this.view.bindSubmit((data) => this.request(data));
    }

    async request(data, confirmed = false) {
      if (this.submitting) return;
      const errors = this.model.validate(data);
      this.view.showErrors(errors);
      if (Object.keys(errors).length) return;
      if (!confirmed) {
        this.view.confirm(data, () => this.request(data, true));
        return;
      }
      this.submitting = true;
      this.view.setLoading(true);
      try {
        const result = await this.model.request(data);
        if (result.status === "queued") {
          this.view.showFeedback(
            `Solicitação ${result.id} registrada na demonstração. Ela pode ser analisada no painel do gestor neste navegador. Nenhum dado foi enviado à empresa.`
          );
        } else {
          this.view.showFeedback("Não foi possível enviar a solicitação. Tente novamente.");
        }
      } catch (error) {
        this.view.showFeedback(error.message || "Não foi possível enviar agora. Tente novamente em instantes.");
      } finally {
        this.view.setLoading(false);
        this.submitting = false;
      }
    }
  }

  Object.assign(window.PlanIT, { AccessController });
})();
