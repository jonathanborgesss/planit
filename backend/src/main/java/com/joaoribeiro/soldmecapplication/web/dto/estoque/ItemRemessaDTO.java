package com.joaoribeiro.soldmecapplication.web.dto.estoque;

import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ItemRemessaDTO {
    private Integer idMaterial;
    private String codigoMaterial;
    private String nomeMaterial;
    private Integer quantidade;
    private BigDecimal valorUnitario;
}
