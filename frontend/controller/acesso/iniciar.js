import "../../utility/transicoes.js";
import "../../utility/workspace-dependencies.js";
import "../../model/acesso/acesso-model.js";
import "../../utility/formularios.js";
import "../../view/acesso/acesso-view.js";
import "./acesso-controller.js";

(function () {
  "use strict";
  const { AccessModel, AccessView, AccessController } = window.PlanIT;
  new AccessController(new AccessModel(), new AccessView()).init();
})();
