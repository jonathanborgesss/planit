package com.joaoribeiro.soldmecapplication.web.dto.esp;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskReceiveDTO {

    @NotNull(message = "O ID do arduino é obrigatório.")
    private Integer idPlanit;

    @NotNull(message = "O ID da tarefa é obrigatório.")
    private Integer idTarefa;

    @NotNull(message = "O tipo é obrigatório.")
    private Integer tipo; // 1 = Receber Tarefa

    private String descricao;

    @JsonProperty("materiais")
    private List<MaterialDTO> materiais;
}
