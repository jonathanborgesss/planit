(function () {
  "use strict";
  const { e, icon, badge, button, empty } = window.PlanIT.dashboardUI;

  function formatarDataHora(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      return new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        timeZone: "America/Sao_Paulo"
      }).format(d);
    } catch {
      return iso;
    }
  }

  Object.assign(window.PlanIT.DashboardView.prototype, {
    devices(state) {
      // Filtrar apenas o dispositivo físico real
      const devices = this.model.data.devices || [];

      const labels = {
        online: ["Conectado (USB)", "green"],
        offline: ["Desconectado", "neutral"],
        connecting: ["Detectando...", "blue"]
      };

      return `
        <div class="results-caption" style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            ${icon("devices")}
            <span>Dispositivo Físico ESP32 do Projeto PlanIT</span>
          </div>
          <div>
            <button type="button" class="button button-sm" data-action="reconnect-esp32" id="btn-reconnect-esp32">
              ${icon("refresh")} Verificar Conexão USB
            </button>
          </div>
        </div>

        <div class="device-grid" style="grid-template-columns: 1fr;">
          ${devices.map((d) => {
            const statusKey = d.online ? "online" : (d.status === "connecting" ? "connecting" : "offline");
            const [statusText, statusClass] = labels[statusKey] || labels.offline;

            return `
              <article class="panel device-card" style="padding: 1.5rem;">
                <div class="device-heading" style="margin-bottom: 1.25rem;">
                  <span class="device-symbol" style="width: 48px; height: 48px;">${icon("devices")}</span>
                  <div>
                    <h2 style="margin: 0; font-size: 1.25rem;">${e(d.name || "ESP32 PlanIT")}</h2>
                    <p style="margin: 0.25rem 0 0 0; color: var(--color-muted, #666);">Identificador: <strong>${e(d.id)}</strong> · Firmware: ${e(d.firmwareVersion || "1.0.0-USB")}</p>
                  </div>
                  <div>
                    ${badge(statusText, statusClass)}
                  </div>
                </div>

                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin-bottom: 1.25rem; padding: 1rem; background: var(--color-surface-subtle, rgba(0,0,0,0.02)); border-radius: 8px;">
                  <div>
                    <small style="color: var(--color-muted, #777); display:block;">Porta Serial USB</small>
                    <strong style="font-size: 1.05rem;">${d.serialPort ? e(d.serialPort) : "<span style='color:var(--color-muted,#999); font-weight:normal;'>Desconectado</span>"}</strong>
                  </div>
                  <div>
                    <small style="color: var(--color-muted, #777); display:block;">Tarefas Pendentes</small>
                    <strong style="font-size: 1.05rem; color: #b45309;">${d.pendingTasks || 0} na fila</strong>
                  </div>
                  <div>
                    <small style="color: var(--color-muted, #777); display:block;">Tarefas Processadas</small>
                    <strong style="font-size: 1.05rem; color: #15803d;">${d.processedTasks || 0} concluídas</strong>
                  </div>
                  <div>
                    <small style="color: var(--color-muted, #777); display:block;">Última Conexão</small>
                    <span>${formatarDataHora(d.lastConnected)}</span>
                  </div>
                  <div>
                    <small style="color: var(--color-muted, #777); display:block;">Última Desconexão</small>
                    <span>${formatarDataHora(d.lastDisconnected)}</span>
                  </div>
                  <div>
                    <small style="color: var(--color-muted, #777); display:block;">Última Comunicação</small>
                    <span>${formatarDataHora(d.lastCommunication)}</span>
                  </div>
                  <div>
                    <small style="color: var(--color-muted, #777); display:block;">Colaborador Vinculado</small>
                    <strong style="font-size: 1.05rem;">${d.employeeName || (d.employeeId ? this.model.employee(d.employeeId)?.name : null) || "<span style='color:var(--color-muted,#999); font-weight:normal;'>Nenhum (Disponível)</span>"}</strong>
                  </div>
                </div>

                <div class="card-footer-actions" style="border-top: 1px solid var(--color-border, #eee); padding-top: 0.75rem; font-size: 0.85rem; color: var(--color-muted, #666); display:flex; justify-content:space-between; align-items:center;">
                  <span>Comunicação Serial USB Exclusiva (115200 baud). Sem dependência de Wi-Fi.</span>
                  <button type="button" class="button button-sm" data-action="assign-device" data-id="${e(d.id)}">${icon("people")} Vincular Colaborador</button>
                </div>
              </article>
            `;
          }).join("") || empty("Nenhum dispositivo encontrado", "Verifique a conexão USB para consultar o dispositivo.", "devices")}
        </div>
      `;
    }
  });
})();
