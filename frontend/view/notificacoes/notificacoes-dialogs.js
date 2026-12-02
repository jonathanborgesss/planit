(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  const { input, actions } = window.PlanIT.dialogUI;
  Object.assign(window.PlanIT.DashboardDialogs.prototype, {
    notifications(role) {
      const records = this.model.activityFor(role);
      const unread = records.filter((a) => !a.read).length;
      return `<div class="notification-toolbar"><span class="muted">${unread ? `${unread} ${unread === 1 ? "não lida" : "não lidas"}` : "Tudo em dia"}</span><button type="button" class="icon-button" data-action="read-notifications" aria-label="Marcar todas como lidas" title="Marcar todas como lidas"${unread ? "" : " disabled"}>${icon("check")}</button></div><div class="notification-list">${records.map((a) => `<article class="notification-item ${a.read ? "" : "unread"}"><span class="notification-symbol">${icon(a.type === "material" ? "materials" : a.type === "people" ? "people" : a.type === "device" ? "devices" : a.type === "calendar" ? "calendar" : "tasks")}</span><div class="notification-copy"><p>${e(a.text)}</p><small>${e(datetime(a.at))}${a.read ? "" : " · Nova"}</small></div>${a.read ? `<span class="notification-read-state" title="Lida" aria-label="Lida">${icon("check")}</span>` : `<button type="button" class="icon-button notification-read" data-action="read-notification" data-id="${e(a.id)}" aria-label="Marcar como lida: ${e(a.text)}" title="Marcar como lida">${icon("check")}</button>`}</article>`).join("") || empty("Nenhuma notificação", "As novas atividades aparecerão aqui.", "bell")}</div>${role === "manager" ? `<button type="button" class="button notification-history" data-route="audit">${icon("clock")}Ver auditoria</button>` : ""}`;
    }
  });
})();
