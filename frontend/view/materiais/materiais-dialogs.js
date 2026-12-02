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
      return `<form data-form="material"><div class="dialog-fields"><div class="full-width">${input("material-name", "name", "Nome do material", "text", "", 'maxlength="100" required')}</div>${suggest("material-unit", "unit", "Unidade de medida", "", units, 'maxlength="25" required')}${locationFields("")}${input("material-stock", "stock", "Saldo inicial", "number", "0", 'min="0" step="1" readonly style="background-color: var(--color-surface-subtle, #f3f4f6); cursor: not-allowed;"')}${input("material-minimum", "minimum", "Saldo mínimo de referência", "number", "0", 'min="0" step="1" required')}</div><p class="form-helper full-width">O saldo inicial é 0. O abastecimento deve ser feito via Remessa NF-e.</p>${actions("Cadastrar material")}</form>`;
    },
    editMaterial(id) {
      const m = this.model.material(id);
      return `<p class="dialog-description">Atualize os dados cadastrais de <strong>${e(m.name)}</strong>.</p>
        <form data-form="material-edit" data-id="${e(id)}">
          <div class="dialog-fields">
            <div class="full-width">${input("material-name", "name", "Nome do material", "text", m.name, 'maxlength="100" required')}</div>
            ${suggest("material-unit", "unit", "Unidade de medida", m.unit, units, 'maxlength="25" required')}
            ${locationFields(m.location)}
            <div class="full-width">
              <label for="material-stock">Saldo Atual (Controlado por Remessas NF-e)</label>
              <input class="form-control" id="material-stock" name="stock" type="number" value="${e(m.stock)}" readonly style="background-color: var(--color-surface-subtle, #f3f4f6); cursor: not-allowed;">
              <small class="muted" style="display:block; margin-top:4px;">Alterações de estoque devem ser feitas exclusivamente por Remessas de NF-e.</small>
            </div>
            ${input("material-minimum", "minimum", "Saldo mínimo", "number", m.minimum, 'min="0" step="1" required')}
          </div>
          ${actions("Salvar alterações")}
        </form>`;
    },
    newRemessa() {
      const today = new Date().toISOString().slice(0, 10);
      const materialsOptions = this.model.data.materials.map(m => `<option value="${m.idMaterial || m.id}">${e(m.name)} (Atual: ${m.stock} ${e(m.unit)})</option>`).join("");

      return `
        <form data-form="remessa">
          <p class="dialog-description">Lançamento de Nota Fiscal de Entrada (NF-e). O estoque contábil será atualizado automaticamente.</p>
          <fieldset class="form-section">
            <legend>${icon("people")} Fornecedor</legend>
            <div class="dialog-fields">
              <div class="full-width">
                <label for="remessa-cnpj">CNPJ do Fornecedor (14 dígitos)</label>
                <input class="form-control" value="11111111111111" id="remessa-cnpj" name="cnpj" type="text" placeholder="Ex.: 12.345.678/0001-95" maxlength="18" required>
              </div>
              <div class="full-width">
                <label for="remessa-razao">Razão Social do Fornecedor</label>
                <input class="form-control" id="remessa-razao" name="razaoSocial" type="text" placeholder="Nome da empresa fornecedora" maxlength="150" required>
              </div>
            </div>
          </fieldset>

          <fieldset class="form-section">
            <legend>${icon("requests")} Dados da Nota Fiscal</legend>
            <div class="dialog-fields">
              <div>
                <label for="remessa-numero">Número da Nota</label>
                <input class="form-control" id="remessa-numero" name="numeroNota" type="text" placeholder="Ex.: 1001" maxlength="20" required>
              </div>
              <div>
                <label for="remessa-serie">Série</label>
                <input class="form-control" id="remessa-serie" name="serie" type="text" placeholder="Ex.: 1" maxlength="10" required>
              </div>
              <div class="full-width">
  <label for="remessa-chave">Chave de Acesso NF-e</label>
  <input
    class="form-control"
    id="remessa-chave"
    name="chaveAcessoNfe"
    type="text"
    placeholder="0000 0000 0000 0000 0000 0000 0000 0000 0000 0000 0000"
    maxlength="44"
    inputmode="numeric"
    autocomplete="off"
    value="63577212992271391153101528397427379060711602"
    required
  >
</div>
              <div>
                <label for="remessa-data">Data de Entrada</label>
                <input class="form-control" id="remessa-data" name="dataEntrada" type="date" value="${today}" required>
              </div>
            </div>
          </fieldset>

          <fieldset class="form-section">
            <legend>${icon("materials")} Item da Remessa</legend>
            <div class="dialog-fields">
              <div class="full-width">
                <label for="remessa-material">Material a abastecer</label>
                <select class="form-select" id="remessa-material" name="idMaterial" required>
                  <option value="">Selecione o material...</option>
                  ${materialsOptions}
                </select>
              </div>
              <div>
                <label for="remessa-qtd">Quantidade recebida</label>
                <input class="form-control" id="remessa-qtd" name="quantidade" type="number" min="1" max="999999" step="1" required>
              </div>
            </div>
          </fieldset>

          ${actions("Lançar Remessa no Estoque")}
        </form>
      `;
    },
    listRemessas(remessas) {
      if (!Array.isArray(remessas) || !remessas.length) {
        return `<p class="muted">Nenhuma remessa de estoque registrada até o momento.</p>`;
      }
      return `
        <div class="table-scroll" style="max-height: 400px; overflow-y:auto;">
          <table class="workspace-table">
            <thead>
              <tr>
                <th>NF-e</th>
                <th>Fornecedor</th>
                <th>Chave de Acesso</th>
                <th>Data</th>
                <th>Itens</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              ${remessas.map(r => `
                <tr>
                  <td><strong>${e(r.numeroNota)}</strong> (Série ${e(r.serie)})</td>
                  <td>${e(r.razaoSocialFornecedor || "—")}<br><small class="muted">${e(r.cnpjFornecedor || "")}</small></td>
                  <td><code style="font-size:0.75rem;">${e(r.chaveAcesso || "—")}</code></td>
                  <td>${e(r.dataEntrada ? r.dataEntrada.slice(0, 10) : "—")}</td>
                  <td>${(r.itens || []).map(i => `${e(i.nomeMaterial || "Material")}: <strong>+${i.quantidade}</strong>`).join("<br>")}</td>
                  <td>${r.ativo ? badge("Ativa", "green") : badge("Estornada", "red")}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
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
