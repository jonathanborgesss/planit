import "../../utility/api.js";
import "../../utility/workspace-dependencies.js";
import "../../model/auth/auth-model.js";
import "../../utility/formularios.js";
import "../../view/auth/support-view.js";
import "../../view/auth/login-view.js";
import "./auth-controller.js";

(function () {
  "use strict";
  const { AuthModel, LoginView, AuthController } = window.PlanIT;
  const view = new LoginView();
  new AuthController(new AuthModel(), view).init();
  view.setLoading(false);
  view.feedback.hidden = true;
  const url = new URL(location.href);
  if (url.searchParams.get("sessao") === "expirada") {
    view.showFeedback("Sua sessão expirou. Entre novamente para continuar.");
    url.searchParams.delete("sessao");
    history.replaceState(null, "", url);
  }
})();
