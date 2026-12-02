package com.joaoribeiro.soldmecapplication.web.dto.esp;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SendDTO {

    @NotNull(message = "O ID do arduino é obrigatório.")
    private Integer idPlanit;

    @NotNull(message = "O tipo de envio é obrigatório.")
    private Integer tipo; // 2..6 (Confirmar Recebimento, Início, Pausa, Adiamento, Conclusão)

    @NotNull(message = "O ID da tarefa a ser enviada é obrigatório.")
    private Integer idTarefa;

    private Long timestamp;
}
