package com.joaoribeiro.soldmecapplication.web.dto.estoque;

import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MaterialTarefaStatusDTO {
    private Integer idMaterial;
    private String codigoMaterial;
    private String nomeMaterial;
    private Integer quantidadeNecessaria;
    private Integer saldoEstoque;
    private Integer quantidadeAlocada;
    private Integer quantidadeFaltante;
    private String statusDisponibilidade; // DISPONIVEL, PARCIAL, INDISPONIVEL
}
