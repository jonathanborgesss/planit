(function () {
  "use strict";
  window.PlanIT = window.PlanIT || {};
  const messages = {
    password: {
      title: "Esqueceu a senha?",
      description:
        "Solicite a recuperação do acesso ao administrador da Soldmec. Informe o e-mail da sua conta para que ele possa identificar seu cadastro."
    }
  };

  function attachSupport() {
    const dialog = document.createElement("dialog");
    dialog.className = "support-dialog";
    dialog.setAttribute("aria-labelledby", "support-title");
    dialog.setAttribute("aria-describedby", "support-description");
    dialog.innerHTML =
      '<button class="dialog-close" type="button" aria-label="Fechar janela"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button><h2 id="support-title"></h2><p id="support-description"></p><button class="btn primary-button w-100" type="button" data-close>Entendi</button>';
    document.body.append(dialog);
    document.querySelectorAll("[data-help]").forEach((button) =>
      button.addEventListener("click", () => {
        const message = messages[button.dataset.help];
        dialog.querySelector("h2").textContent = message.title;
        dialog.querySelector("p").textContent = message.description;
        dialog.showModal();
      })
    );
    dialog.querySelectorAll("button").forEach((button) => button.addEventListener("click", () => dialog.close()));
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        dialog.close();
    });
  }

  Object.assign(window.PlanIT, { attachSupport });
})();
