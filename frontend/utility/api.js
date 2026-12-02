(function () {
  "use strict";
  window.PlanIT = window.PlanIT || {};

  const API_BASE_URL = "http://localhost:8080/api/v1";

  const API = {
    baseUrl: API_BASE_URL,

    async request(endpoint, options = {}) {
      const url = `${this.baseUrl}${endpoint}`;
      const defaultHeaders = {
        "Content-Type": "application/json"
      };

      const token = sessionStorage.getItem("soldmec.token") || localStorage.getItem("soldmec.token");
      if (token) {
        defaultHeaders["Authorization"] = `Bearer ${token}`;
      }

      const config = {
        ...options,
        headers: {
          ...defaultHeaders,
          ...(options.headers || {})
        }
      };
      const canTimeOut = !config.method || config.method === "GET" || endpoint === "/auth/authenticate";
      const timeout = canTimeOut ? AbortSignal.timeout(12000) : null;
      if (timeout) config.signal = config.signal ? AbortSignal.any([config.signal, timeout]) : timeout;

      try {
        const response = await fetch(url, config);
        let data = null;
        const contentType = response.headers.get("content-type");
        const body = await response.text();
        if (contentType?.includes("application/json") && body) {
          try {
            data = JSON.parse(body);
          } catch (error) {
            if (response.ok) throw error;
          }
        } else data = body;

        if (!response.ok) {
          const errorMessage =
            (typeof data === "object" && (data?.message || data?.error)) ||
            `Erro na requisição (${response.status})`;
          const error = new Error(errorMessage);
          error.status = response.status;
          error.data = data;
          throw error;
        }

        return data;
      } catch (err) {
        if (err.name === "TimeoutError") {
          throw Object.assign(new Error("O servidor demorou a responder. Tente novamente.", { cause: err }), { code: "timeout" });
        }
        if (err instanceof TypeError && !err.status) {
          const message = navigator.onLine
            ? "Não foi possível conectar ao servidor. Tente novamente em instantes."
            : "Sem conexão. Verifique sua internet e tente novamente.";
          throw Object.assign(new Error(message, { cause: err }), { code: "connection" });
        }
        throw err;
      }
    },

    async post(endpoint, body) {
      return this.request(endpoint, {
        method: "POST",
        body: JSON.stringify(body)
      });
    },

    async put(endpoint, body) {
      return this.request(endpoint, {
        method: "PUT",
        body: JSON.stringify(body)
      });
    },

    async get(endpoint, options = {}) {
      return this.request(endpoint, {
        ...options,
        method: "GET"
      });
    },

    async delete(endpoint) {
      return this.request(endpoint, {
        method: "DELETE"
      });
    }
  };

  Object.assign(window.PlanIT, { API });
})();
