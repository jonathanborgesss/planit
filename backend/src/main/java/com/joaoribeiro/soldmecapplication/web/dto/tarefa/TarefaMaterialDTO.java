package com.joaoribeiro.soldmecapplication.web.dto.tarefa;

import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TarefaMaterialDTO {
    private Integer idMaterial;
    private String material; // nome do material
    private Integer quantidade;
}
