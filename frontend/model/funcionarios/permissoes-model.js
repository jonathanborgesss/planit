(function () {
  "use strict";
  const employeePermissions = {
    tasks: { label: "Tarefas", description: "Consultar as tarefas atribuídas ao funcionário." },
    calendar: { label: "Cronograma", description: "Consultar a agenda da empresa." },
    materials: { label: "Materiais", description: "Consultar recebimentos e o estoque da empresa." },
    requests: { label: "Solicitações", description: "Acompanhar os próprios pedidos de materiais." },
    taskStatus: {
      label: "Alterar situação de tarefas",
      description: "Aceitar, iniciar, pausar e concluir as próprias tarefas.",
      requires: ["tasks"]
    },
    taskExport: {
      label: "Gerar relatórios de tarefas",
      description: "Baixar relatórios PDF e Excel com as próprias tarefas.",
      requires: ["tasks"]
    },
    requestCreate: {
      label: "Solicitar materiais",
      description: "Abrir pedidos de materiais nas próprias tarefas.",
      requires: ["tasks", "requests"]
    },
    requestReceive: {
      label: "Confirmar recebimento",
      description: "Confirmar a entrega dos materiais solicitados.",
      requires: ["requests"]
    },
    materialConsume: {
      label: "Registrar uso de materiais",
      description: "Registrar o consumo no saldo de materiais recebidos.",
      requires: ["materials"]
    }
  };

  Object.assign(window.PlanIT.DashboardModel.prototype, {
    previewEmployee() {
      if (this.authenticatedEmployee) {
        return this.authenticatedEmployee;
      }
      if (this.authenticatedEmployeeEmail !== undefined) {
        const found = this.data.employees.find((employee) => employee.email?.toLowerCase() === this.authenticatedEmployeeEmail);
        if (found) return found;
      }
      return this.employee(this.previewEmployeeId) || this.employee("FUN-001") || this.data.employees[0];
    },
    employeePermission(employee, key) {
      if (!employee) return false;
      if (this.minhasPermissoes) {
        const mapping = {
          tasks: "tarefas.verProprias",
          calendar: "cronograma.verProprio",
          materials: "materiais.verDasTarefas",
          requests: "solicitacoes.verProprias",
          taskStatus: "tarefas.alterarEstadoProprias",
          requestCreate: "solicitacoes.criar",
          requestReceive: "materiais.confirmarRecebimento",
          materialConsume: "materiais.verDasTarefas"
        };
        if (Object.hasOwn(mapping, key) && this.minhasPermissoes[mapping[key]] !== undefined) {
          return Boolean(this.minhasPermissoes[mapping[key]]);
        }
      }
      return Boolean(Object.hasOwn(employeePermissions, key) && employee.permissions?.[key] !== false);
    },
    canUse(role, key) {
      if (role === "manager") return true;
      if (role !== "employee") return false;
      const employee = this.previewEmployee();
      if (!employee?.active) return false;
      const permission = employeePermissions[key];
      if (!Object.hasOwn(employeePermissions, key) || !this.employeePermission(employee, key)) return false;
      // A granted action never overrides a denied prerequisite area.
      return (permission.requires || []).every((required) => this.canUse(role, required));
    },
    setEmployeePermission(id, key, enabled) {
      if (this.actor?.role !== "manager") throw new Error("Somente o gestor pode alterar permissões.");
      const employee = this.employee(id);
      if (!employee?.active) throw new Error("Selecione um funcionário ativo.");
      if (!Object.hasOwn(employeePermissions, key) || typeof enabled !== "boolean")
        throw new Error("Permissão inválida.");
      const previous = this.employeePermission(employee, key);
      if (previous === enabled) return;

      const permissions = employee.permissions;
      const pendingAction = this.pendingAction;
      const audit = this.data.audit.slice();
      employee.permissions = { ...permissions, [key]: enabled };
      const { label } = employeePermissions[key];
      this.pendingAction = `Permissão ${enabled ? "liberada" : "revogada"}: ${label}`;
      if (this.save()) return;

      if (permissions === undefined) delete employee.permissions;
      else employee.permissions = permissions;
      this.data.audit = audit;
      this.pendingAction = pendingAction;
      throw new Error("O navegador não permitiu salvar a permissão. Tente novamente.");
    }
  });
  Object.assign(window.PlanIT, { employeePermissions });
})();
