package com.joaoribeiro.soldmecapplication.domain.model.jornada;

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
@Table(name = "EstadoFuncionario", schema = "dbo")
public class EstadoFuncionario {

    @Id
    @Column(name = "idEstadoFuncionario")
    private Integer idEstadoFuncionario;

    @Column(name = "codigoEstado", nullable = false, length = 50, unique = true)
    private String codigoEstado;

    @Column(name = "descricao", nullable = false, length = 100)
    private String descricao;
}
