(function () {
  "use strict";
  const { e, icon, avatar, date, datetime, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  const actions = (text) =>
    `<div class="dialog-actions">${button("Cancelar", "close-dialog")}<button type="submit" class="button button-dark">${e(text)}</button></div>`;
  const input = (id, name, label, type = "text", value = "", attrs = "") =>
    `<div><label for="${id}">${e(label)}</label><input class="form-control" id="${id}" name="${name}" type="${type}" value="${e(value)}" ${attrs}></div>`;
  const suggest = (id, name, label, value, suggestions, attrs) => {
    const options = new Map();
    for (const suggestion of suggestions) {
      const [key, caption] = Array.isArray(suggestion) ? suggestion : [suggestion, ""];
      const text = key?.trim();
      if (text && !options.has(text.toLocaleLowerCase("pt-BR"))) {
        options.set(text.toLocaleLowerCase("pt-BR"), `<option value="${e(text)}">${e(caption)}</option>`);
      }
    }
    return input(id, name, label, "text", value, `list="${id}-suggestions" ${attrs}`) +
      `<datalist id="${id}-suggestions">${[...options.values()].join("")}</datalist>`;
  };
  class DashboardDialogs {
    constructor(model) {
      this.model = model;
    }
  }
  Object.assign(window.PlanIT, { DashboardDialogs, dialogUI: { input, actions, suggest } });
})();
