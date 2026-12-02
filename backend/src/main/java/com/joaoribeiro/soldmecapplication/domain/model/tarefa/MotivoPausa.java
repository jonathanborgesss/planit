package com.joaoribeiro.soldmecapplication.domain.model.tarefa;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.*;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "MotivoPausa", schema = "dbo")
public class MotivoPausa {

    @Id
    @Column(name = "idMotivoPausa")
    private Integer idMotivoPausa;

    @Column(name = "codigoMotivo", nullable = false, length = 50, unique = true)
    private String codigoMotivo;

    @Column(name = "descricao", nullable = false, length = 150)
    private String descricao;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo;
}
