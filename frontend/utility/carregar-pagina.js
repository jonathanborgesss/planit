(function () {
  "use strict";
  const module = document.currentScript.dataset.module;
  const workspace = document.querySelector("#workspace-content");
  const feedback = workspace || document.querySelector("#form-feedback");
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  status.className = "page-loading-message";
  status.textContent = workspace ? "Verificando sessão…" : "Preparando o acesso…";
  feedback.replaceChildren(status);
  feedback.hidden = false;

  import(new URL(module, document.currentScript.src).href)
    .then(({ default: ready }) => ready)
    .catch((error) => {
      console.error("Falha ao inicializar a página do PlanIT:", error);
      status.textContent = "Não foi possível iniciar esta página.";
      const retry = document.createElement("button");
      retry.className = workspace ? "button" : "btn primary-button";
      retry.type = "button";
      retry.textContent = "Tentar novamente";
      retry.addEventListener("click", () => location.reload());
      feedback.replaceChildren(status, retry);
      feedback.hidden = false;
    });
})();
