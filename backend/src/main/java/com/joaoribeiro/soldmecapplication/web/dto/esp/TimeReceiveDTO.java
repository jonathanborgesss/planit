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
public class TimeReceiveDTO {

    @NotNull(message = "O ID do arduino é obrigatório.")
    private Integer idPlanit;

    @NotNull(message = "O tipo é obrigatório.")
    private Integer tipo; // 0 = Receber Tempo

    @NotNull(message = "O tempo enviado é obrigatório.")
    private Long tempo;
}
