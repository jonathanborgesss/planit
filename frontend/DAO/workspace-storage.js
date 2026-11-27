(function () {
  "use strict";
  window.PlanIT = window.PlanIT || {};
  // As chaves antigas preservam os dados existentes após a mudança para PlanIT.
  window.PlanIT.WorkspaceStore = {
    read() {
      return JSON.parse(localStorage.getItem("kivo.demo.workspace.v1") || "null");
    },
    write(data) {
      localStorage.setItem("kivo.demo.workspace.v1", JSON.stringify(data));
    },
    saveTheme(theme) {
      localStorage.setItem("kivo.theme", theme);
    }
  };
})();
