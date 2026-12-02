(function () {
  "use strict";
  window.PlanIT = window.PlanIT || {};
  const apply = (value) => {
    const theme = value === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.bsTheme = theme;
    try {
      sessionStorage.setItem("soldmec.theme", theme);
    } catch {
      /* storage opcional */
    }
  };
  let saved = "light";
  try {
    saved = sessionStorage.getItem("soldmec.theme") || saved;
  } catch {
    /* Tema claro se a preferência não puder ser lida. */
  }
  apply(saved);
  window.PlanIT.theme = Object.freeze({ apply });
})();
