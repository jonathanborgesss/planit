(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  const { input, actions, suggest } = window.PlanIT.dialogUI;
  const locations = window.PlanIT.materialLocation;
  const units = [["un", "Unidade"], ["m", "Metro"], ["kg", "Quilograma"], ["g", "Grama"], ["L", "Litro"], ["mL", "Mililitro"], ["cx", "Caixa"], ["pct", "Pacote"]];
  const locationFields = (value) => {
    const location = locations.split(value);
    return `<fieldset class="form-section full-width"><legend>Localização física</legend><div class="dialog-fields">
      ${suggest("material-location-type", "locationType", "Tipo de localização", location.type, locations.types, 'maxlength="100" placeholder="Ex.: Prateleira"')}
      ${input("material-location-label", "locationLabel", "Identificação", "text", location.label, 'maxlength="100" placeholder="Ex.: A"')}
      ${input("material-location-index", "locationIndex", "Índice ou posição", "text", location.index, 'maxlength="100" placeholder="Ex.: 01"')}
    </div></fieldset>`;
  };
  Object.assign(window.PlanIT.DashboardDialogs.prototype, {
    newMaterial() {
      return `<form data-form="material"><div class="dialog-fields"><div class="full-width">${input("material-name", "name", "Nome do material", "text", "", 'maxlength="100" required')}</div>${suggest("material-unit", "unit", "Unidade de medida", "", units, 'maxlength="25" required')}${locationFields("")}${input("material-stock", "stock", "Saldo inicial", "number", "0", 'min="0" step="1" required')}${input("material-minimum", "minimum", "Saldo mínimo de referência", "number", "0", 'min="0" step="1" required')}</div>${actions("Cadastrar material")}</form>`;
    },
    editMaterial(id) {
      const m = this.model.material(id);
      return `<p class="dialog-description">Atualize os dados de <strong>${e(m.name)}</strong> e ajuste o saldo disponível.</p>
        <form data-form="material-edit" data-id="${e(id)}">
          <div class="dialog-fields">
            <div class="full-width">${input("material-name", "name", "Nome do material", "text", m.name, 'maxlength="100" required')}</div>
            ${suggest("material-unit", "unit", "Unidade de medida", m.unit, units, 'maxlength="25" required')}
            ${locationFields(m.location)}
            <div>
              <label for="material-stock">Novo saldo disponível</label>
              <div class="material-stock-control">
                <button type="button" class="button" data-material-stock-step="down" aria-label="Diminuir saldo" aria-controls="material-stock">−</button>
                <input class="form-control" id="material-stock" name="stock" type="number" value="${e(m.stock)}" min="0" max="2147483647" step="1" inputmode="numeric" required>
                <button type="button" class="button" data-material-stock-step="up" aria-label="Aumentar saldo" aria-controls="material-stock">+</button>
              </div>
            </div>
            ${input("material-minimum", "minimum", "Saldo mínimo", "number", m.minimum, 'min="0" step="1" required')}
            <p class="form-helper full-width mb-0" data-material-stock-summary role="status"></p>
            <div class="full-width" data-material-stock-details hidden>
              <label for="material-stock-reason">Justificativa da alteração (opcional)</label>
              <textarea class="form-control" id="material-stock-reason" rows="2" maxlength="500" aria-describedby="material-stock-reason-help" placeholder="Ex.: reposição, consumo ou correção de inventário"></textarea>
              <p class="form-helper mb-0" id="material-stock-reason-help">A justificativa fica disponível durante a revisão e não será salva.</p>
            </div>
          </div>
          ${actions("Revisar alteração")}
        </form>`;
    },
    consumeMaterial(requestId, materialId) {
      const request = this.model.requests("employee").find((r) => r.id === requestId);
      const item = request?.items.find((i) => i.materialId === materialId);
      if (!item) throw new Error("Material não disponível neste perfil.");
      const available = item.received - (item.consumed || 0);
      return `<form data-form="consumption" data-id="${e(requestId)}"><input type="hidden" name="materialId" value="${e(materialId)}"><p class="dialog-description">${e(this.model.material(materialId)?.name)} · Saldo recebido: ${available} ${e(this.model.material(materialId)?.unit)}. O uso será descontado apenas dos seus materiais.</p><div class="dialog-fields">${input("consumption-quantity", "quantity", "Quantidade utilizada", "number", "", 'min="0.01" step="any" max="' + available + '" required')}<div class="full-width"><label for="consumption-note">Observação (opcional)</label><textarea id="consumption-note" name="note" class="form-control" maxlength="500"></textarea></div></div>${actions("Revisar uso")}</form>`;
    }
  });
})();
