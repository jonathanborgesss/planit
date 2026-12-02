(function () {
  "use strict";
  const { taskStatuses: statuses, offsetDate, todayISO, isISODate } = window.PlanIT;
  const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");

  Object.assign(window.PlanIT.DashboardModel.prototype, {
    async createEmployee(data) {
      if (!data.name?.trim() || window.PlanIT.emailError(data.email) || !data.job?.trim() || !data.department?.trim())
        throw new Error("Preencha nome, cargo, setor e um e-mail válido.");

      if (window.PlanIT.API) {
        try {
          const res = await window.PlanIT.API.post("/funcionarios", {
            name: data.name.trim(),
            email: data.email.trim(),
            phone: data.phone || "",
            job: data.job.trim(),
            department: data.department.trim(),
            photo: data.photo || "",
            color: data.color || "sand",
            active: true,
            password: data.password
          });

          if (res) {
            const employee = {
              id: res.id,
              idFuncionario: res.idFuncionario,
              name: res.name,
              email: res.email,
              phone: res.phone || "",
              job: res.job,
              department: res.department,
              photo: res.photo || "",
              active: res.active !== false,
              color: res.color || "sand",
              createdAt: res.createdAt || todayISO()
            };

            const existingIndex = this.data.employees.findIndex((e) => e.id === employee.id || e.email.toLowerCase() === employee.email.toLowerCase());
            if (existingIndex >= 0) {
              this.data.employees[existingIndex] = employee;
            } else {
              this.data.employees.push(employee);
            }
            this.save();
            return employee;
          }
          throw new Error("O servidor não retornou o funcionário cadastrado.");
        } catch (err) {
          throw new Error(err.message || "Erro ao cadastrar funcionário no banco de dados.");
        }
      }

      const employee = {
        id: this.id("FUN", this.data.employees),
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone || "",
        job: data.job.trim(),
        department: data.department.trim(),
        photo: data.photo || "",
        active: true,
        color: "sand",
        createdAt: this.today
      };
      this.data.employees.push(employee);
      this.save();
      return employee;
    },

    async updateEmployee(id, data) {
      if (window.PlanIT.API) {
        try {
          const res = await window.PlanIT.API.put(`/funcionarios/${id}`, data);
          if (res) {
            const emp = this.employee(id);
            if (emp) Object.assign(emp, res);
            this.save();
            return res;
          }
        } catch (err) {
          throw new Error(err.message || "Erro ao atualizar funcionário no banco de dados.");
        }
      }
      const emp = this.employee(id);
      if (emp) Object.assign(emp, data);
      this.save();
    },

    approveAccess(id) {
      const request = this.data.accessRequests.find((r) => r.id === id && r.status === "pending");
      if (!request) throw new Error("Solicitação não encontrada.");
      this.createEmployee(request);
      request.status = "approved";
      this.save();
    },

    async deactivateEmployee(id) {
      if (this.data.tasks.some((t) => t.employeeId === id && !["done", "refused", "cancelled"].includes(t.status)))
        throw new Error("Reatribua ou finalize as tarefas abertas antes de desativar este funcionário.");

      if (window.PlanIT.API) {
        try {
          await window.PlanIT.API.delete(`/funcionarios/${id}`);
        } catch (err) {
          throw new Error(err.message || "Erro ao desativar funcionário no banco de dados.");
        }
      }

      const employee = this.employee(id);
      if (employee) {
        employee.active = false;
        this.save();
      }
    },

    employees(state = {}) {
      return this.data.employees
        .filter((p) => {
          const device = this.data.devices.find((d) => (d.employeeId && (d.employeeId === p.id || d.employeeId === p.codigoMatricula)) || (d.idFuncionario && (d.idFuncionario === p.idFuncionario || d.idFuncionario === p.id))) || null;
          return (
            (!state.query ||
              `${p.name} ${p.job} ${p.department}`
                .toLocaleLowerCase("pt-BR")
                .includes(state.query.toLocaleLowerCase("pt-BR"))) &&
            (!state.peopleDepartment || p.department === state.peopleDepartment) &&
            (!state.peopleConnection || (state.peopleConnection === "online" ? (device && device.online) : (!device || !device.online))) &&
            (!state.peopleStatus || (state.peopleStatus === "active" ? p.active : !p.active))
          );
        })
        .sort(
          (a, b) =>
            (state.peopleSort === "desc" ? -1 : 1) * a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" })
        );
    }
  });
})();
