const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const storage = new Map();
const dialog = {
  open: false,
  close() {
    this.open = false;
  }
};
const timers = [];
const context = vm.createContext({
  window: { PlanIT: { DashboardDialogs: class {}, dashboardRoutes: {}, dashboardUI: {} } },
  document: { documentElement: { dataset: { theme: "dark" } }, querySelector: () => dialog },
  sessionStorage: { getItem: () => null },
  setTimeout: (callback) => timers.push(callback),
  clearTimeout() {}
});
for (const file of ["painel-controller.js", "compartilhado-controller.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../frontend/controller/compartilhado", file), "utf8"), context);
}
const { PlanIT } = context.window;
PlanIT.theme = {
  apply: (value) => {
    context.document.documentElement.dataset.theme = value;
  }
};
const controller = new PlanIT.DashboardController(
  { today: "2026-10-29" },
  {
    confirm() {
      dialog.open = true;
    },
    toast(message, error) {
      if (error) throw new Error(message);
    },
    closeMenu() {},
    closePopover() {}
  }
);
controller.model.saveTheme = (value) => {
  storage.set("theme", value);
  return true;
};
controller.model.addAudit = () => {};
controller.model.save = () => {};
controller.closeProfile = () => {};
controller.render = () => {};
controller.notify = () => {};
const target = (action, id) => {
  const button = { dataset: { action, id }, tagName: "BUTTON" };
  button.closest = (selector) => (selector === ".profile-area" ? null : button);
  return button;
};
const click = (button) => controller.click({ target: button });

for (const theme of ["light", "dark", "light"]) {
  const before = context.document.documentElement.dataset.theme;
  click(target("set-theme", theme));
  assert.equal(dialog.open, true);
  assert.equal(context.document.documentElement.dataset.theme, before, "Aguardar confirmação");
  click(target("confirm-action"));
  assert.equal(dialog.open, false);
  assert.equal(context.document.documentElement.dataset.theme, theme);
  assert.equal(controller.state.theme, theme);
  assert.equal(controller.confirmedTarget, null);
}
click(target("set-theme", "dark"));
click(target("cancel-confirm"));
assert.equal(context.document.documentElement.dataset.theme, "light", "Cancelar preserva o tema");
assert.equal(controller.pendingConfirmation, null);

controller.input({ target: { id: "task-search", value: "Inspeção" } });
timers.pop()();
assert.equal(controller.state.query, "Inspeção");
assert.equal(controller.state.page, 1);
console.log("OK: confirmar e cancelar troca de tema; busca mantém a referência ao controlador.");
