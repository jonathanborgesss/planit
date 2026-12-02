(function () {
  "use strict";
  const { dashboardRoutes, offsetDate } = window.PlanIT;
  const { e, button } = window.PlanIT.dashboardUI;
  const quantityFormat = new Intl.NumberFormat("pt-BR");
  function materialStockSummary(material, stock, unit) {
    const difference = stock - material.stock;
    const previous = `${quantityFormat.format(material.stock)} ${material.unit}`;
    const next = `${quantityFormat.format(stock)} ${unit}`.trimEnd();
    const changeUnit = unit.toLocaleLowerCase("pt-BR") === material.unit.trim().toLocaleLowerCase("pt-BR") ? ` ${unit}` : "";
    const change = `${difference > 0 ? "+" : ""}${quantityFormat.format(difference)}${changeUnit}`;
    return `Quantidade anterior: ${previous} · Nova quantidade: ${next} · Diferença: ${change}`;
  }
  Object.assign(window.PlanIT.DashboardController.prototype, {
    generateEmployeePassword() {
      const field = document.getElementById("employee-password");
      if (!field) return;
      try {
        field.value = window.PlanIT.provisionalPassword();
      } catch {
        this.view.showDialogError("A geração automática está indisponível. Digite uma senha provisória.");
      }
    },
    filterParticipants(form) {
      const query = form.querySelector("#participant-search").value.trim().toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{M}/gu, "");
      const options = [...form.querySelectorAll("[data-participant-option]")];
      let selected = 0;
      for (const option of options) {
        const checked = option.querySelector("input").checked;
        const name = option.textContent.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{M}/gu, "");
        if (checked) selected++;
        option.hidden = !checked && !name.includes(query);
      }
      form.querySelector("#participants-empty").hidden = options.some((option) => !option.hidden);
      form.querySelector("#participants-count").textContent = `Selecionados: ${selected}`;
    },
    input(event) {
      if (event.target.id === "participant-search") return this.filterParticipants(event.target.form);
      const form = event.target.form;
      if (form?.dataset.form === "material-edit" && ["stock", "unit"].includes(event.target.name))
        return this.renderMaterialStockChange(form);
      const { id, value } = event.target;
      if (id === "audit-search") {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => {
          this.state.auditQuery = value;
          this.state.auditPage = 1;
          this.render();
        }, 150);
        return;
      }
      if (id === "global-search") {
        const results = document.querySelector("#global-search-results");
        if (!results.dataset.loading && !results.querySelector('[data-action="retry-search"]'))
          results.innerHTML = this.dialogs.searchResults(value, this.state);
        return;
      }
      if (id === "task-search" || id === "directory-search") {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => {
          this.state.query = value;
          this.state.page = 1;
          this.state.selected.clear();
          this.render();
        }, 150);
      }
    },
    change(event) {
      const form = event.target.form;
      if (form?.dataset.form === "material-edit" && ["stock", "unit"].includes(event.target.name))
        return this.renderMaterialStockChange(form);
      const target = event.target;
      const auditKeys = {
        "audit-actor": "auditActor",
        "audit-operation": "auditOperation",
        "audit-entity": "auditEntity",
        "audit-area": "auditArea",
        "audit-date": "auditDate"
      };
      if (auditKeys[target.id]) {
        this.state[auditKeys[target.id]] = target.value;
        this.state.auditPage = 1;
        this.render(".audit-table");
      }
      if (target.id === "people-sort") {
        this.state.peopleSort = target.value;
        this.render(".employee-grid");
      }
      if (target.id === "device-sort") {
        this.state.deviceSort = target.value;
        this.render(".device-grid");
      }
      if (target.id === "device-employee" || target.id === "device-connection") {
        this.state[target.id === "device-employee" ? "deviceEmployee" : "deviceConnection"] = target.value;
        this.render(".device-grid");
      }
      if (target.id === "task-date-start" || target.id === "task-date-end") {
        if (!target.value || !target.reportValidity()) return;
        this.state[target.id === "task-date-start" ? "dateStart" : "dateEnd"] = target.value;
        this.state.page = 1;
        this.state.selected.clear();
        this.render(".table-panel");
      }
      if (target.id === "analytics-department") {
        this.state.analyticsDepartment = target.value;
        this.render(".productivity-list");
      }
      if (target.id === "calendar-date" && target.value) {
        this.state.calendarAnchor = this.state.calendarMonth = target.value;
        this.render();
      }
      const peopleKeys = {
        "people-department": "peopleDepartment",
        "people-connection": "peopleConnection",
        "people-status": "peopleStatus"
      };
      if (peopleKeys[target.id]) {
        this.state[peopleKeys[target.id]] = target.value;
        this.render();
      }
      if (target.closest("#task-filters") && target.tagName === "SELECT") {
        this.state[target.name] = target.value;
        this.state.page = 1;
        this.state.selected.clear();
        this.render();
      }
      if (target.id === "period-select") {
        this.state.period = target.value;
        this.state.page = 1;
        this.state.selected.clear();
        this.render(true);
      }
      if (target.id === "task-sort") {
        this.state.sort = target.value;
        this.state.page = 1;
        this.render();
      }
      if (target.dataset.action === "select-task") {
        target.checked ? this.state.selected.add(target.dataset.id) : this.state.selected.delete(target.dataset.id);
        this.render();
      }
      if (target.dataset.action === "select-all") {
        document.querySelectorAll('[data-action="select-task"]').forEach((box) => {
          target.checked ? this.state.selected.add(box.dataset.id) : this.state.selected.delete(box.dataset.id);
        });
        this.render();
      }
      if (target.hasAttribute?.("data-quantity-toggle")) {
        target.closest(".material-row").querySelector('input[type="number"]').disabled = !target.checked;
      }
      if (target.id === "request-task") {
        const task = this.allowedTask(target.value) ? this.model.task(target.value) : null;
        target.form.querySelector("#request-materials").innerHTML = this.dialogs.requestMaterials(task);
      }
      if (target.name === "participantIds") this.filterParticipants(target.form);
      if (target.id === "employee-photo") this.loadPhoto(target);
    },
    async submit(form, confirmed = false) {
      if (form.dataset.submitting) return;
      const type = form.dataset.form,
        id = form.dataset.id;
      const permission = { consumption: "materialConsume", request: "requestCreate" }[type];
      if (permission && !this.model.canUse(this.state.role, permission))
        return this.view.showDialogError("Seu perfil não tem permissão para esta ação.");
      const fd = new FormData(form),
        data = Object.fromEntries(fd);
      if (!form.reportValidity()) return;
      const temporaryRate = window.PlanIT.reportUI?.readRate(form);
      if (Number.isNaN(temporaryRate)) return this.view.showDialogError("Informe uma tarifa válida para a estimativa.");
      if (["employee", "profile", "material", "material-edit"].includes(type) && /\p{N}/u.test(data.name)) {
        const currentName = type === "material-edit" ? this.model.material(id)?.name
          : type === "profile" ? this.model.profile(this.state.role)?.name : undefined;
        if (data.name.trim() !== currentName?.trim())
          return this.view.showDialogError("O nome não pode conter números.");
      }
      if (type === "task" && data.description.length > 127)
        return this.view.showDialogError('Use até 127 caracteres em "O que precisa ser feito?".');
      if (type === "material" || type === "material-edit") {
        const location = { type: data.locationType.trim(), label: data.locationLabel.trim(), index: data.locationIndex.trim() };
        if (!location.type && (location.label || location.index)) {
          return this.view.showDialogError("Informe o tipo de localização.");
        }
        const { format, split } = window.PlanIT.materialLocation;
        const previous = id ? this.model.material(id)?.location : "";
        data.location = JSON.stringify(location) === JSON.stringify(split(previous)) ? (previous || "") : format(location);
        if (data.location.length > 100) return this.view.showDialogError("Use até 100 caracteres na localização completa.");
      }
      const requestTaskId = type === "request" ? id || data.taskId : null;
      if (type === "request" && (data.requestType !== "materials" || !this.allowedTask(requestTaskId))) {
        return this.view.showDialogError("Selecione uma tarefa disponível para solicitar materiais.");
      }
      if (type !== "filters" && !confirmed) {
        if (type === "profile") {
          const error = window.PlanIT.emailError(data.email);
          if (error) return this.view.showDialogError(error);
        }
        if (["task", "reschedule"].includes(type)) {
          const endDate = data.endDate || data.date;
          if (!data.endTime) return this.view.showDialogError("O horário de término previsto é obrigatório.");
          if (`${endDate}T${data.endTime}:00` <= `${data.date}T${data.time}:00`) {
            return this.view.showDialogError("O término previsto deve ser posterior ao início programado.");
          }
        }
        if (type === "employee") {
          const error = window.PlanIT.passwordError(data.password || "") || window.PlanIT.emailError(data.email);
          if (error) return this.view.showDialogError(error);
        }
        if (type === "request" && !fd.getAll("materials").length)
          return this.view.showDialogError("Selecione ao menos um material.");
        if (
          type === "delivery" &&
          !this.model.data.requests.find((r) => r.id === id)?.items.some((i) => Number(data[i.materialId]) > 0)
        )
          return this.view.showDialogError("Informe ao menos uma quantidade para entregar.");
        const [title, description] = this.formSummary(type, data, fd, id, form);
        this.confirm(() => this.submit(form, true), title, description);
        return;
      }
      const submitters = [...form.querySelectorAll('button[type="submit"]:enabled')];
      form.dataset.submitting = "true";
      submitters.forEach((button) => { button.disabled = true; });
      try {
        if (type === "consumption") {
          this.model.consumeMaterial(id, data.materialId, Number(data.quantity), data.note, this.state.role);
          this.view.closeDialog();
          this.render();
          this.notify("Uso de material registrado.");
        } else if (type === "task") {
          if (this.state.role !== "manager") throw new Error("Somente o gestor pode cadastrar tarefas.");
          const materials = fd.getAll("materials").map((materialId) => ({
            materialId, quantity: Number(fd.get(`quantity-${materialId}`))
          }));
          const task = await this.model.createTask({ ...data, materials });
          this.setTemporaryRate?.(task.employeeId, temporaryRate);
          this.view.closeDialog();
          this.navigate("tasks", { period: task.date === this.model.today ? "today" : "all", status: "", query: "", selected: new Set(), taskId: task.id });
          this.notify("Tarefa cadastrada e enfileirada para o ESP32.");
        } else if (type === "filters") {
          Object.assign(this.state, {
            status: data.status || "",
            priority: data.priority || "",
            employee: data.employee || "",
            page: 1,
            selected: new Set()
          });
          this.render();
        } else if (type === "request") {
          this.model.createRequest(
            requestTaskId,
            fd
              .getAll("materials")
              .map((materialId) => ({ materialId, quantity: Number(fd.get(`quantity-${materialId}`)) })),
            data.note || ""
          );
          this.view.closeDialog();
          this.render();
          this.notify("Solicitação registrada neste navegador.");
        } else if (type === "delivery") {
          if (this.state.role === "employee")
            throw new Error("A entrega é registrada pelo responsável pelos materiais.");
          this.model.deliverRequest(id, data, {
            date: data.deliveryDate,
            time: data.deliveryTime,
            note: data.deliveryNote
          });
          this.render();
          this.openRequest(id);
          this.notify("Entrega registrada. Aguarde a confirmação do funcionário.");
        } else if (type === "reschedule") {
          if (this.state.role !== "manager") throw new Error("Somente o gestor pode reagendar.");
          await this.model.reschedule(id, data.date, data.time, data.endTime, data.endDate);
          this.setTemporaryRate?.(this.model.task(id)?.employeeId, temporaryRate);
          this.render();
          this.openTask(id);
          this.notify("Tarefa reagendada.");
        } else if (type === "task-pause") {
          await this.model.pauseTask(id, data.idMotivoPausa, data.motivoPausa);
          this.view.closeDialog();
          this.render();
          this.openTask(id);
          this.notify("Tarefa pausada com registro do motivo.");
        } else if (type === "general-request") {
          await this.model.createGeneralRequest(data);
          this.view.closeDialog();
          this.render();
          this.notify("Solicitação geral enviada com sucesso.");
        } else if (type === "general-request-message") {
          await this.model.sendGeneralRequestMessage(id, data.texto);
          const sol = await this.model.getGeneralRequest(id);
          this.view.dialog("Detalhes da Solicitação", this.dialogs.generalRequestDetail(sol, this.state));
          this.render();
          this.notify("Mensagem enviada.");
        } else if (type === "remessa") {
          if (this.state.role !== "manager") throw new Error("Somente o gestor pode lançar remessas.");
          await this.model.createRemessa(data);
          this.view.closeDialog();
          this.render();
          this.notify("Remessa e saldo de estoque atualizados.");
        } else if (type === "employee") {
          if (this.state.role !== "manager") throw new Error("Somente o gestor pode cadastrar funcionários.");
          const error = window.PlanIT.passwordError(data.password || "");
          if (error) throw new Error(error);
          const employee = await this.model.createEmployee({ ...data, photo: this.photo });
          this.setTemporaryRate?.(employee.id, temporaryRate);
          form.reset();
          this.photo = "";
          this.view.closeDialog();
          this.render();
          this.notify("Funcionário cadastrado no banco de dados.");
        } else if (type === "material") {
          if (this.state.role === "employee") throw new Error("Este perfil consulta os materiais.");
          await this.model.createMaterial({ ...data, stock: Number(data.stock), minimum: Number(data.minimum) });
          this.view.closeDialog();
          this.render();
          this.notify("Material incluído no catálogo e persistido no banco.");
        } else if (type === "material-edit") {
          if (this.state.role !== "manager") throw new Error("Somente o gestor pode editar materiais.");
          await this.model.updateMaterial(id, { ...data, stock: Number(data.stock), minimum: Number(data.minimum) });
          this.view.closeDialog();
          this.render();
          this.notify("Material atualizado no banco de dados.");
        } else if (type === "event") {
          if (this.state.role !== "manager") throw new Error("Somente o gestor pode alterar a agenda.");
          await this.model.saveEvent({ ...data, participantIds: fd.getAll("participantIds") }, id);
          this.state.calendarAnchor = data.date;
          this.view.closeDialog();
          this.navigate("calendar", { calendarAnchor: data.date });
          this.notify("Compromisso salvo na agenda corporativa.");
        } else if (type === "profile") {
          await this.model.updateProfile(this.state.role, { ...data, photo: this.photo });
          this.view.closeDialog();
          this.render();
          this.notify("Perfil atualizado no banco de dados.");
        } else if (type === "device") {
          if (this.state.role !== "manager") throw new Error("Somente o gestor pode alterar vínculos.");
          await this.model.assignDevice(id, data.employeeId);
          this.view.closeDialog();
          this.render();
          this.notify("Vínculo do dispositivo atualizado.");
        }
      } catch (error) {
        this.view.showDialogError(error.message || "Confira os dados e tente novamente.");
      } finally {
        delete form.dataset.submitting;
        submitters.forEach((button) => { button.disabled = false; });
      }
    },
    confirm(run, title, description, onCancel) {
      this.pendingConfirmation = run;
      this.onConfirmationCancel = onCancel;
      this.view.confirm(title, description);
    },
    cancelConfirmation(dismissed = true) {
      this.pendingConfirmation = null;
      const onCancel = this.onConfirmationCancel;
      this.onConfirmationCancel = null;
      const dialog = document.querySelector("#confirm-dialog");
      if (dialog.open) dialog.close();
      if (dismissed) onCancel?.();
    },
    needsConfirmation(action) {
      return [
        "logout",
        "status",
        "receive-request",
        "read-notification",
        "read-notifications",
        "set-theme"
      ].includes(action);
    },
    actionSummary(action, target) {
      const id = target.dataset.id;
      if (action === "status") {
        const status = target.dataset.status,
          task = this.model.task(id);
        const labels = {
          doing: task?.status === "paused" ? "Retomar tarefa?" : "Iniciar tarefa?",
          paused: "Pausar tarefa?",
          done: "Concluir tarefa?",
          accepted: "Aceitar tarefa?",
          deferred: "Adiar tarefa?",
          refused: "Recusar tarefa?"
        };
        return [
          labels[status],
          `${task?.title || id}. ${status === "doing" ? "O cronômetro começará a contar. Ao iniciar, você confirma o aceite e a conferência dos materiais." : status === "paused" ? "O cronômetro será pausado e o tempo será preservado." : status === "done" ? "O cronômetro será encerrado e a conclusão ficará no histórico." : "A nova situação ficará registrada no histórico."}`
        ];
      }
      if (action === "receive-request")
        return [
          "Confirmar recebimento?",
          `Pedido ${id}: confirme somente os materiais que foram entregues. A confirmação libera a tarefa quando todos os itens estiverem recebidos.`
        ];
      if (action === "read-notification")
        return ["Marcar como lida?", "Esta notificação deixará de aparecer como nova."];
      if (action === "logout")
        return ["Você quer realmente sair?", "Você voltará ao login. Os dados salvos serão mantidos."];
      if (action === "read-notifications")
        return ["Marcar notificações como lidas?", "As notificações exibidas deixarão de aparecer como novas."];
      if (action === "set-theme")
        return [
          "Alterar tema?",
          `A interface passará a usar o tema ${id === "dark" ? "escuro" : "claro"}. A preferência será mantida nas outras páginas.`
        ];
      return [
        "Sair do painel?",
        "Você voltará à tela de login. As alterações salvas neste navegador serão preservadas."
      ];
    },
    stepMaterialStock(button) {
      const form = button.form;
      const stock = form.elements.stock;
      if (form.dataset.submitting) return;
      if (!Number.isFinite(stock.valueAsNumber)) stock.value = this.model.material(form.dataset.id).stock;
      if (button.dataset.materialStockStep === "up") stock.stepUp();
      else stock.stepDown();
      this.renderMaterialStockChange(form);
    },
    renderMaterialStockChange(form) {
      const stock = form.elements.stock;
      const material = this.model.material(form.dataset.id);
      const changed = stock.validity.valid && stock.valueAsNumber !== Number(material.stock);
      form.querySelector("[data-material-stock-details]").hidden = !changed;
      form.querySelector("[data-material-stock-summary]").textContent = changed
        ? materialStockSummary(material, stock.valueAsNumber, form.elements.unit.value.trim())
        : "";
    },
    formSummary(type, data, fd, id, form) {
      if (type === "consumption")
        return [
          "Registrar uso de material?",
          `${this.model.material(data.materialId)?.name}: ${data.quantity} (${this.model.material(data.materialId)?.unit}). O saldo dos seus materiais será reduzido; o estoque da empresa não muda.`
        ];
      if (type === "task")
        return [
          "Cadastrar tarefa?",
          `${data.title} · ${this.model.employee(data.employeeId)?.name}. Início previsto em ${data.date.split("-").reverse().join("/")} às ${data.time}${data.endTime ? "–" + data.endTime : ""}. Local: ${data.location || "não informado"}.`
        ];
      if (type === "material-edit") {
        const material = this.model.material(id);
        const stock = Number(data.stock);
        const unit = data.unit.trim();
        const changed = stock !== Number(material.stock);
        const summary = changed ? materialStockSummary(material, stock, unit) : `Saldo disponível: ${quantityFormat.format(stock)} ${unit}`;
        const note = changed ? form.querySelector("#material-stock-reason").value.trim() : "";
        const reason = note ? ` Justificativa (somente para revisão): ${note}` : "";
        return ["Salvar alteração do material?", `${data.name}. ${summary}. Saldo mínimo: ${quantityFormat.format(Number(data.minimum))} ${unit}.${reason}`];
      }
      if (type === "material")
        return ["Cadastrar material?", `${data.name} · saldo inicial: ${data.stock} ${data.unit}.`];
      if (type === "request")
        return [
          "Registrar solicitação de materiais?",
          fd
            .getAll("materials")
            .map((mid) => `${this.model.material(mid)?.name}: ${fd.get("quantity-" + mid)}`)
            .join(", ") + ". O pedido ficará disponível neste navegador."
        ];
      if (type === "delivery")
        return [
          "Registrar entrega?",
          this.model.data.requests
            .find((r) => r.id === id)
            .items.filter((i) => Number(data[i.materialId]) > 0)
            .map((i) => `${this.model.material(i.materialId)?.name}: ${data[i.materialId]}`)
            .join("; ") +
            `. Entrega em ${data.deliveryDate.split("-").reverse().join("/")} às ${data.deliveryTime}. O saldo será descontado do estoque.${data.deliveryNote?.trim() ? "\nObservação: " + data.deliveryNote.trim() : ""}`
        ];
      if (type === "profile")
        return ["Salvar alterações do perfil?", `${data.name} · ${data.email}${data.phone ? " · " + data.phone : ""}.`];
      if (type === "employee")
        return [
          "Cadastrar funcionário?",
          `${data.name} · ${data.job} · ${data.department}. Confira o e-mail: ${data.email}.`
        ];
      if (type === "event")
        return [
          "Salvar compromisso?",
          `${data.title} · ${data.date.split("-").reverse().join("/")} · ${data.time || "Dia inteiro"}. Participantes selecionados: ${fd.getAll("participantIds").length}.`
        ];
      if (type === "reschedule")
        return [
          "Reagendar tarefa?",
          `Novo início previsto em ${data.date.split("-").reverse().join("/")} às ${data.time}${data.endTime ? "–" + data.endTime : ""}. A tarefa voltará a aguardar confirmação.`
        ];
      if (type === "device")
        return [
          "Salvar vínculo do dispositivo?",
          `${this.model.deviceName(id)} será vinculado a ${this.model.employee(data.employeeId)?.name || "nenhum funcionário"}.`
        ];
      return ["Salvar alterações?", "Confira as informações antes de confirmar."];
    }
  });
})();
