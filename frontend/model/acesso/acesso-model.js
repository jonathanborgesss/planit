(function () {
  "use strict";
  window.PlanIT = window.PlanIT || {};
  const { emailError } = window.PlanIT;

  class AccessModel {
    validate(data) {
      const errors = {};
      if (data.firstName.length < 2 || !/\p{L}/u.test(data.firstName)) errors.firstName = "Informe seu nome.";
      if (data.lastName.length < 2 || !/\p{L}/u.test(data.lastName)) errors.lastName = "Informe seu sobrenome.";
      const invalidEmail = emailError(data.email);
      if (invalidEmail) errors.email = invalidEmail;
      let phone = data.phone.replace(/\D/g, "");
      if (phone.startsWith("55") && phone.length > 11) phone = phone.slice(2);
      if (!/^[1-9]{2}[2-9]\d{7,8}$/.test(phone) || /[^\d\s()+.-]/.test(data.phone))
        errors.phone = "Informe um telefone válido com DDD.";
      return errors;
    }

    async request(data) {
      // Integração local da demonstração. Substituir pela API quando disponível.
      const workspace = new window.PlanIT.DashboardModel();
      workspace.setActor("visitor", { id: "request:" + data.email, name: data.firstName + " " + data.lastName });
      const request = workspace.createAccessRequest(data);
      return { status: "queued", id: request.id };
    }
  }

  Object.assign(window.PlanIT, { AccessModel });
})();
