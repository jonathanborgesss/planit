(function () {
  "use strict";
  const locationTypes = ["Prateleira", "Armário", "Gaveta", "Área", "Estante", "Depósito"];
  function splitMaterialLocation(value = "") {
    const text = value || "";
    const divider = " — ";
    const dividerPosition = text.indexOf(divider);
    const main = dividerPosition < 0 ? text : text.slice(0, dividerPosition);
    const index = dividerPosition < 0 ? "" : text.slice(dividerPosition + divider.length);
    const legacy = !index && main.match(/^(.+\s+[^\s-]+)-(\d+)$/u);
    const location = legacy ? legacy[1] : main;
    const knownType = locationTypes.find((type) => location.toLocaleLowerCase("pt-BR").startsWith(type.toLocaleLowerCase("pt-BR") + " "));
    const separator = knownType ? knownType.length : location.lastIndexOf(" ");
    if (separator > 0 && (knownType || index || legacy)) {
      return { type: location.slice(0, separator), label: location.slice(separator + 1), index: index || legacy?.[2] || "" };
    }
    return { type: location, label: "", index: index || "" };
  }
  function formatMaterialLocation({ type, label, index }) {
    return [[type, label].map((value) => value?.trim()).filter(Boolean).join(" "), index?.trim()].filter(Boolean).join(" — ");
  }
  window.PlanIT.materialLocation = { types: locationTypes, split: splitMaterialLocation, format: formatMaterialLocation };

  Object.assign(window.PlanIT.DashboardModel.prototype, {
    async createMaterial(data) {
      if (
        !data.name?.trim() ||
        !data.unit?.trim() ||
        !Number.isFinite(data.stock) ||
        data.stock < 0 ||
        !Number.isFinite(data.minimum) ||
        data.minimum < 0
      )
        throw new Error("Confira o nome, a unidade e os saldos do material.");

      if (window.PlanIT.API) {
        try {
          const res = await window.PlanIT.API.post("/materiais", {
            name: data.name.trim(),
            unit: data.unit.trim(),
            stock: Number(data.stock),
            minimum: Number(data.minimum),
            location: (data.location || "").trim()
          });

          if (res) {
            const material = {
              id: res.id,
              idMaterial: res.idMaterial,
              name: res.name,
              unit: res.unit,
              stock: res.stock,
              minimum: res.minimum,
              location: res.location
            };
            this.data.materials.push(material);
            this.save();
            return material;
          }
        } catch (err) {
          console.error("Erro ao cadastrar material:", err);
          throw new Error(err.message || "Erro ao cadastrar material no banco de dados.");
        }
      }

      this.data.materials.push({
        id: this.id("MAT", this.data.materials),
        name: data.name.trim(),
        unit: data.unit.trim(),
        stock: data.stock,
        minimum: data.minimum,
        location: data.location.trim()
      });
      this.save();
    },

    async updateMaterial(id, data) {
      const material = this.material(id);
      if (
        !material ||
        !data.name?.trim() ||
        !data.unit?.trim() ||
        !Number.isInteger(data.stock) ||
        data.stock < 0 ||
        !Number.isInteger(data.minimum) ||
        data.minimum < 0
      )
        throw new Error("Confira o nome, a unidade e os saldos do material.");

      const changes = {
        name: data.name.trim(),
        unit: data.unit.trim(),
        stock: data.stock,
        minimum: data.minimum,
        location: (data.location || "").trim()
      };

      const api = window.PlanIT.API;
      if (api) {
        const endpoint = `/materiais/${id}`;
        try {
          await api.put(endpoint, changes);
        } catch (err) {
          console.error("Erro ao atualizar material:", err);
          throw new Error(err.message || "Erro ao atualizar material no banco de dados.");
        }
        // A resposta do PUT pode trazer o material anterior à atualização via SQL.
        const saved = await api.get(endpoint, { cache: "no-store" }).catch(() => null);
        Object.assign(material, changes, saved);
        this.save();
        return material;
      }

      const previous = material.stock;
      Object.assign(material, changes);
      this.log(
        `Material atualizado: ${material.name}. Saldo: ${previous} → ${material.stock} ${material.unit}.`,
        "material"
      );
      this.save();
    },

    async deleteMaterial(id) {
      if (window.PlanIT.API) {
        try {
          await window.PlanIT.API.delete(`/materiais/${id}`);
        } catch (err) {
          throw new Error(err.message || "Erro ao excluir material do banco de dados.");
        }
      }
      this.data.materials = this.data.materials.filter((m) => m.id !== id);
      this.save();
    },

    consumeMaterial(requestId, materialId, quantity, note, role) {
      if (role !== "employee") throw new Error("O consumo deve ser registrado pelo funcionário.");
      if (!this.canUse(role, "materialConsume")) throw new Error("Seu perfil não tem permissão para registrar consumo.");
      const request = this.requests(role).find((r) => r.id === requestId);
      const item = request?.items.find((i) => i.materialId === materialId);
      const available = item ? item.received - (item.consumed || 0) : 0;
      if (!item || !Number.isFinite(quantity) || quantity <= 0 || quantity > available)
        throw new Error("Informe uma quantidade dentro do saldo recebido.");
      item.consumed = (item.consumed || 0) + quantity;
      request.consumption = request.consumption || [];
      request.consumption.push({
        materialId,
        quantity,
        note: String(note || "")
          .trim()
          .slice(0, 500),
        at: new Date().toISOString()
      });
      this.log(
        `Consumo de ${quantity} ${this.material(materialId)?.unit} de ${this.material(materialId)?.name} no pedido ${requestId}.`,
        "material"
      );
      this.save();
    },

    async createRemessa(data) {
      if (!data.cnpj || !data.razaoSocial || !data.numeroNota || !data.chaveAcessoNfe) {
        throw new Error("Preencha todos os campos obrigatórios da remessa e da nota fiscal.");
      }
      const rawCnpj = data.cnpj.replace(/\D/g, "");
      if (rawCnpj.length !== 14) {
        throw new Error("O CNPJ deve conter exatamente 14 dígitos numéricos.");
      }
      const rawChave = data.chaveAcessoNfe.replace(/\D/g, "");
      if (rawChave.length !== 44) {
        throw new Error("A chave de acesso da NF-e deve conter exatamente 44 dígitos numéricos.");
      }
      const idMat = parseInt(data.idMaterial, 10);
      const qtd = parseFloat(data.quantidade);
      if (!idMat || !qtd || qtd <= 0) {
        throw new Error("Selecione um material e informe uma quantidade válida maior que zero.");
      }

      if (window.PlanIT.API) {
        const payload = {
          cnpj: rawCnpj,
          razaoSocial: data.razaoSocial.trim(),
          numeroNota: data.numeroNota.trim(),
          serie: (data.serie || "1").trim(),
          chaveAcessoNfe: rawChave,
          dataEntrada: data.dataEntrada ? `${data.dataEntrada}T10:00:00` : new Date().toISOString(),
          itens: [
            {
              idMaterial: idMat,
              quantidade: qtd
            }
          ]
        };
        await window.PlanIT.API.post("/remessas", payload);

        // Recarrega materiais com saldos atualizados
        const mats = await window.PlanIT.API.get("/materiais").catch(() => null);
        if (Array.isArray(mats)) {
          this.data.materials = mats.map(m => ({
            id: m.id,
            idMaterial: m.idMaterial,
            name: m.name,
            unit: m.unit,
            stock: m.stock,
            minimum: m.minimum,
            location: m.location
          }));
          this.save();
        }
      }
      this.log(`Remessa NF-e ${data.numeroNota} cadastrada com sucesso.`, "material");
    },

    async listRemessas() {
      if (window.PlanIT.API) {
        try {
          return await window.PlanIT.API.get("/remessas");
        } catch (e) {
          console.warn("Erro ao carregar remessas:", e);
          return [];
        }
      }
      return [];
    },

    async estornarRemessa(idRemessa, motivo) {
      if (window.PlanIT.API) {
        await window.PlanIT.API.post(`/remessas/${idRemessa}/estornar`, { motivo: motivo || "Estorno solicitado pelo gestor" });
        const mats = await window.PlanIT.API.get("/materiais").catch(() => null);
        if (Array.isArray(mats)) {
          this.data.materials = mats.map(m => ({
            id: m.id,
            idMaterial: m.idMaterial,
            name: m.name,
            unit: m.unit,
            stock: m.stock,
            minimum: m.minimum,
            location: m.location
          }));
          this.save();
        }
      }
    }
  });
})();
