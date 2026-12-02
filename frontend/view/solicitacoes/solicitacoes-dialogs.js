(function () {
  "use strict";
  const { taskStatuses, offsetDate } = window.PlanIT;
  const { e, icon, avatar, date, datetime, displayDate, badge, statusBadge, requestBadge, priority, button, empty } =
    window.PlanIT.dashboardUI;
  const { input, actions } = window.PlanIT.dialogUI;
  Object.assign(window.PlanIT.DashboardDialogs.prototype, {
    requestMaterials(task) {
      if (!this.model.canRequestMaterials(task)) return '<p class="form-helper">Selecione uma tarefa para ver os materiais.</p>';
      return task.materialIds.map((id) => this.model.material(id)).filter(Boolean).map((m) => `
        <div class="material-row">
          <label class="material-check"><input type="checkbox" name="materials" value="${e(m.id)}" data-quantity-toggle>
            <span>${e(m.name)}<small>${e(m.unit)}</small></span>
          </label>
          <div><label class="visually-hidden" for="qty-${e(m.id)}">Quantidade de ${e(m.name)}</label>
            <input class="form-control" type="number" id="qty-${e(m.id)}" name="quantity-${e(m.id)}" min="1" max="9999" step="1" value="1" required disabled>
          </div>
        </div>`).join("");
    },
    newRequest(id, state) {
      const task = this.model.task(id);
      const tasks = id ? [] : this.model.requestableTasks(state.role);
      if (!task && !tasks.length) return empty("Nenhuma tarefa disponível", "A solicitação precisa estar vinculada a uma tarefa aberta com materiais.", "requests");
      const taskField = task ? `<p>${e(task.title)}</p>` : `<div><label for="request-task">Tarefa</label>
        <select class="form-select" id="request-task" name="taskId" required><option value="">Selecione sua tarefa</option>
          ${tasks.map((item) => `<option value="${e(item.id)}">${e(item.title)} · ${e(item.id)}</option>`).join("")}
        </select></div>`;
      return `<p class="dialog-description">A solicitação fica disponível neste navegador.</p>
        <form data-form="request" data-id="${e(id)}"><div class="dialog-fields">
          <div><label for="request-type">Tipo de solicitação</label><select class="form-select" id="request-type" name="requestType" required><option value="materials">Materiais</option></select></div>
          ${taskField}</div>
          <fieldset class="form-section mt-3"><legend>Materiais solicitados</legend><div id="request-materials">${this.requestMaterials(task)}</div></fieldset>
          <div><label for="request-note">Observação <span class="muted">(opcional)</span></label><textarea class="form-control" name="note" id="request-note" maxlength="1000"></textarea></div>
          ${actions("Registrar solicitação")}
        </form>`;
    },
    requestDetail(id, state) {
      const r = this.model.data.requests.find((r) => r.id === id),
        task = this.model.task(r.taskId),
        status = this.model.requestStatus(r);
      const canDeliver = state.role === "manager" && r.items.some((i) => i.delivered < i.quantity);
      const canReceive = this.model.canUse(state.role, "requestReceive") && r.items.some((i) => i.delivered > i.received);
      const now = new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/Sao_Paulo"
      }).format(new Date());
      return `${requestBadge(status)}<h3 class="detail-title">${e(task?.title)}</h3><div class="request-registration"><span>${icon("people")}${e(this.model.employee(r.employeeId)?.name)}</span><span>${icon("calendar")}Pedido registrado em ${e(date(r.date))}, ${e(r.time)}</span></div>${r.note ? `<p class="dialog-description">${e(r.note)}</p>` : ""}<div class="table-scroll"><table class="workspace-table"><thead><tr><th>Material</th><th>Pedido</th><th>Entregue</th><th>Recebido</th><th>Utilizado</th><th>Com funcionário</th></tr></thead><tbody>${r.items.map((i) => `<tr><td>${e(this.model.material(i.materialId)?.name)}<span class="task-subline">${e(this.model.material(i.materialId)?.unit)}</span></td><td>${i.quantity}</td><td>${i.delivered}</td><td>${i.received}</td><td>${i.consumed || 0}</td><td>${i.received - (i.consumed || 0)}</td></tr>`).join("")}</tbody></table></div>${
        canDeliver
          ? `<section class="detail-section"><h3>${icon("materials")}Registrar entrega</h3><p class="form-helper">Informe os itens entregues e os detalhes do recebimento.</p><form data-form="delivery" data-id="${e(id)}">${r.items
              .filter((i) => i.delivered < i.quantity)
              .map((i) => {
                const m = this.model.material(i.materialId),
                  max = Math.min(m.stock, i.quantity - i.delivered);
                return `<div class="material-row"><span>${e(m.name)}<small>Saldo: ${m.stock} ${e(m.unit)} · faltam ${i.quantity - i.delivered}</small></span><div><label class="visually-hidden" for="delivery-${e(m.id)}">Entregar ${e(m.name)}</label><input class="form-control" type="number" id="delivery-${e(m.id)}" name="${e(m.id)}" value="0" min="0" max="${max}" step="1"${max === 0 ? " disabled" : ""}></div></div>`;
              })
              .join(
                ""
              )}<div class="dialog-fields delivery-fields">${input("delivery-date", "deliveryDate", "Data da entrega", "date", this.model.today, "required")}${input("delivery-time", "deliveryTime", "Horário da entrega", "time", now, "required")}<div class="full-width"><label for="delivery-note">Descrição / observação (opcional)</label><textarea class="form-control" id="delivery-note" name="deliveryNote" maxlength="1000" placeholder="Ex.: entregue na oficina, recebido pelo funcionário…"></textarea></div></div><p class="form-helper">A data e a hora do registro serão gravadas automaticamente ao confirmar.</p><div class="dialog-actions"><button type="submit" class="button button-dark">${icon("check")}Registrar entrega</button></div></form></section>`
          : ""
      }${canReceive ? `<div class="dialog-actions">${button("Confirmar recebimento", "receive-request", id, "button-dark", "check")}</div>` : ""}${
        (r.deliveries || []).length
          ? `<section class="detail-section"><h3>${icon("clock")}Histórico de entregas</h3><div class="delivery-history">${[
              ...r.deliveries
            ]
              .reverse()
              .map(
                (d) =>
                  `<article><strong>${e(date(d.date, true))} · ${e(d.time)}</strong><ul>${d.items.map((i) => `<li>${e(this.model.material(i.materialId)?.name)} · ${i.quantity} ${e(this.model.material(i.materialId)?.unit)}</li>`).join("")}</ul>${d.note ? `<p>${e(d.note)}</p>` : ""}<small>Registrado em ${e(datetime(d.registeredAt))}</small></article>`
              )
              .join("")}</div></section>`
          : ""
      }${
        (r.consumption || []).length
          ? `<section class="detail-section"><h3>${icon("materials")}Histórico de uso</h3>${[...r.consumption]
              .reverse()
              .map(
                (c) =>
                  `<div class="material-row"><span>${e(this.model.material(c.materialId)?.name)} · ${c.quantity} ${e(this.model.material(c.materialId)?.unit)}${c.note ? `<small>${e(c.note)}</small>` : ""}</span><small>${e(datetime(c.at))}</small></div>`
              )
              .join("")}</section>`
          : ""
      }<p class="form-helper mt-4">${status === "received" ? "Recebimento confirmado. A tarefa está liberada se não houver outros pedidos pendentes." : "A entrega e a confirmação pelo funcionário são registradas separadamente."}</p>`;
    },
    newGeneralRequest() {
      return `
        <form data-form="general-request">
          <p class="dialog-description">Abra uma solicitação geral ou chamado para a administração/gestão.</p>
          <div class="dialog-fields">
            <div class="full-width">
              <label for="gen-subject">Assunto (Obrigatório)</label>
              <input class="form-control" id="gen-subject" name="assunto" maxlength="150" placeholder="Ex.: Manutenção predial, Dúvida de RH, Ajuste de escala..." required>
            </div>
            <div class="full-width">
              <label for="gen-desc">Descrição Detalhada</label>
              <textarea class="form-control" id="gen-desc" name="descricao" rows="4" maxlength="1000" placeholder="Descreva sua solicitação com clareza..." required></textarea>
            </div>
          </div>
          ${actions("Enviar Solicitação")}
        </form>
      `;
    },
    generalRequestDetail(solicitacao, state) {
      if (!solicitacao) return `<p class="muted">Solicitação não encontrada.</p>`;
      const msgs = solicitacao.mensagens || [];
      const statusClass = {
        "Aberta": "yellow",
        "Em andamento": "blue",
        "Concluída": "green",
        "Cancelada": "neutral"
      }[solicitacao.status] || "neutral";

      return `
        <div class="general-request-detail">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <div>
              <span class="badge-status ${statusClass}">${e(solicitacao.status)}</span>
              <span class="muted" style="margin-left:8px; font-size:0.85rem;">Protocolo #${solicitacao.idSolicitacaoGeral}</span>
            </div>
            ${solicitacao.status !== "Concluída" && solicitacao.status !== "Cancelada" ? `
              <button type="button" class="button button-sm button-soft" data-action="complete-general-request" data-id="${solicitacao.idSolicitacaoGeral}">${icon("check")} Marcar Concluída</button>
            ` : ""}
          </div>

          <h3 class="detail-title" style="margin-bottom:0.5rem;">${e(solicitacao.assunto)}</h3>
          <p class="dialog-description" style="margin-bottom:1rem; padding:0.75rem; background:var(--color-surface-subtle,#f8f9fa); border-radius:6px;">
            ${e(solicitacao.descricao)}
          </p>

          <fieldset class="form-section">
            <legend>${icon("chat")} Mensagens e Respostas (${msgs.length})</legend>
            <div class="messages-thread" style="max-height:220px; overflow-y:auto; display:flex; flex-direction:column; gap:0.5rem; margin-bottom:1rem;">
              ${msgs.map(m => `
                <div style="padding:0.6rem; border-radius:6px; background:${m.papel === "Gestor" ? "#e0f2fe" : "#f1f5f9"};">
                  <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:2px;">
                    <strong>${e(m.nomeAutor || m.autorIdentificador || "Usuário")} (${e(m.papel || "Autor")})</strong>
                    <span class="muted">${e(m.dataEnvio ? m.dataEnvio.replace("T", " ").slice(0, 16) : "")}</span>
                  </div>
                  <div style="font-size:0.9rem;">${e(m.texto)}</div>
                </div>
              `).join("") || '<p class="muted" style="font-size:0.85rem;">Nenhuma mensagem adicional trocada.</p>'}
            </div>

            ${solicitacao.status !== "Concluída" && solicitacao.status !== "Cancelada" ? `
              <form data-form="general-request-message" data-id="${solicitacao.idSolicitacaoGeral}">
                <div class="full-width">
                  <label for="msg-text">Responder / Adicionar mensagem</label>
                  <textarea class="form-control" id="msg-text" name="texto" rows="2" maxlength="500" placeholder="Escreva sua resposta..." required></textarea>
                </div>
                <div style="margin-top:0.5rem; display:flex; justify-content:flex-end;">
                  <button type="submit" class="button button-sm button-dark">${icon("arrow")} Enviar Mensagem</button>
                </div>
              </form>
            ` : '<p class="muted" style="font-size:0.85rem;">Esta solicitação foi finalizada e não aceita novas mensagens.</p>'}
          </fieldset>
        </div>
      `;
    }
  });
})();
