package com.joaoribeiro.soldmecapplication.web.dto.tarefa;

import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HistoricoTarefaDTO {
    private String text;
    private String at;
    private String origin;
}
