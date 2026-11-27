(function () {
  "use strict";
  window.PlanIT = window.PlanIT || {};
  /** Comportamentos de formulário compartilhados entre as Views. */
  class FormView {
    constructor(selector) {
      this.form = document.querySelector(selector);
      this.fields = [...this.form.querySelectorAll('input:not([type="checkbox"])')];
      this.submit = this.form.querySelector('[type="submit"]');
      this.submitLabel = this.submit.querySelector("span");
      this.idleLabel = this.submitLabel.textContent;
      this.feedback = this.form.querySelector("#form-feedback");
      for (const field of this.fields) {
        field.addEventListener("input", () => {
          this.clearError(field);
          this.feedback.hidden = true;
        });
        if (field.dataset.phoneMask === "br") this.bindPhoneMask(field);
        if (field.type === "email")
          field.addEventListener("blur", () => {
            field.value = field.value.trim();
            const error = field.value ? window.PlanIT.emailError(field.value) : "";
            if (error) this.showFieldError(field, error);
            else this.clearError(field);
          });
      }
    }

    static formatPhone(value) {
      let digits = value.replace(/\D/g, "");
      if (digits.length > 11 && digits.startsWith("55")) digits = digits.slice(2);
      digits = digits.slice(0, 11);
      if (!digits) return "";
      if (digits.length <= 2) return `(${digits}`;
      const number = digits.slice(2);
      const split = digits.length > 10 ? 5 : 4;
      return `(${digits.slice(0, 2)}) ${number.slice(0, split)}${number.length > split ? "-" + number.slice(split) : ""}`;
    }

    bindPhoneMask(field) {
      const applyMask = () => {
        const raw = field.value;
        const caret = field.selectionStart ?? raw.length;
        let digitsBefore = raw.slice(0, caret).replace(/\D/g, "").length;
        const allDigits = raw.replace(/\D/g, "");
        if (allDigits.length > 11 && allDigits.startsWith("55")) digitsBefore = Math.max(0, digitsBefore - 2);
        field.value = FormView.formatPhone(raw);
        let position = 0;
        while (position < field.value.length && digitsBefore > 0) {
          if (/\d/.test(field.value[position])) digitsBefore--;
          position++;
        }
        field.setSelectionRange(position, position);
      };
      field.addEventListener("input", applyMask);
      field.addEventListener("change", applyMask);
      field.addEventListener("paste", (event) => {
        if (!event.clipboardData) return;
        event.preventDefault();
        field.setRangeText(event.clipboardData.getData("text"), field.selectionStart, field.selectionEnd, "end");
        field.dispatchEvent(new Event("input", { bubbles: true }));
      });
      field.addEventListener("beforeinput", (event) => {
        if (event.inputType === "insertText" && event.data && /\D/.test(event.data)) {
          event.preventDefault();
          return;
        }
        if (field.selectionStart !== field.selectionEnd) return;
        const caret = field.selectionStart;
        let start = caret;
        let end = caret;
        // Ao apagar um separador, apaga também o dígito adjacente.
        if (event.inputType === "deleteContentBackward" && caret > 0 && /\D/.test(field.value[caret - 1])) {
          start--;
          while (start > 0 && /\D/.test(field.value[start])) start--;
        } else if (
          event.inputType === "deleteContentForward" &&
          caret < field.value.length &&
          /\D/.test(field.value[caret])
        ) {
          while (end < field.value.length && /\D/.test(field.value[end])) end++;
          end = Math.min(end + 1, field.value.length);
        } else return;
        event.preventDefault();
        field.setRangeText("", start, end, "end");
        field.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }

    getData() {
      return Object.fromEntries(
        this.fields.map((field) => [field.name, field.name === "password" ? field.value : field.value.trim()])
      );
    }

    bindSubmit(handler) {
      this.form.addEventListener("submit", (event) => {
        event.preventDefault();
        handler(this.getData());
      });
    }

    clearError(field) {
      field.removeAttribute("aria-invalid");
      const error = document.getElementById(`${field.id}-error`);
      error.textContent = "";
      error.hidden = true;
    }

    showFieldError(field, message) {
      field.setAttribute("aria-invalid", "true");
      const error = document.getElementById(`${field.id}-error`);
      error.textContent = message;
      error.hidden = false;
    }

    showErrors(errors) {
      this.feedback.hidden = true;
      for (const field of this.fields) {
        this.clearError(field);
        if (!errors[field.name]) continue;
        this.showFieldError(field, errors[field.name]);
      }
      this.fields.find((field) => errors[field.name])?.focus();
    }

    setLoading(loading) {
      this.submit.disabled = loading;
      this.form.setAttribute("aria-busy", String(loading));
      this.submitLabel.textContent = loading ? "Aguarde…" : this.idleLabel;
    }

    showFeedback(message) {
      this.feedback.textContent = message;
      this.feedback.hidden = false;
      this.feedback.focus();
    }
  }

  Object.assign(window.PlanIT, { FormView });
})();
