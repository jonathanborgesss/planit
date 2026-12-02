(function () {
  "use strict";
  window.PlanIT = window.PlanIT || {};
  const { FormView } = window.PlanIT;
  const { attachSupport } = window.PlanIT;

  class LoginView extends FormView {
    constructor() {
      super("#login-form");
      this.password = this.form.elements.password;
      this.remember = this.form.elements.rememberPassword;
      this.toggle = document.querySelector("#toggle-password");
      this.capsWarning = document.querySelector("#caps-warning");
    }

    getData() {
      return { ...super.getData(), rememberPassword: this.remember.checked };
    }

    setPasswordVisibility(show) {
      this.password.type = show ? "text" : "password";
      this.toggle.setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha");
      this.toggle.setAttribute("aria-pressed", String(show));
      this.toggle.dataset.visible = String(show);
    }

    bindInteractions() {
      this.toggle.addEventListener("click", () => this.setPasswordVisibility(this.password.type === "password"));
      this.remember.addEventListener("change", () => {
        document.querySelector("#remember-hint").hidden = !this.remember.checked;
      });
      const updateCaps = (event) => {
        this.capsWarning.hidden = !event.getModifierState?.("CapsLock");
      };
      this.password.addEventListener("keydown", updateCaps);
      this.password.addEventListener("keyup", updateCaps);
      this.password.addEventListener("blur", () => {
        this.capsWarning.hidden = true;
      });
      attachSupport();
    }

    clearPassword() {
      this.password.value = "";
      this.setPasswordVisibility(false);
      this.capsWarning.hidden = true;
    }
  }

  Object.assign(window.PlanIT, { LoginView });
})();
