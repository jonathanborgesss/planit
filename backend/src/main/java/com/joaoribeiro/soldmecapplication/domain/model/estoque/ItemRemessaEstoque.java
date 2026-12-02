package com.joaoribeiro.soldmecapplication.domain.model.estoque;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "ItemRemessaEstoque", schema = "dbo")
public class ItemRemessaEstoque {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idItemRemessaEstoque")
    private Integer idItemRemessaEstoque;

    @Column(name = "idRemessaEstoque", nullable = false)
    private Integer idRemessaEstoque;

    @Column(name = "idMaterial", nullable = false)
    private Integer idMaterial;

    @Column(name = "quantidade", nullable = false)
    private Integer quantidade;

    @Column(name = "valorUnitario")
    private BigDecimal valorUnitario;
}
