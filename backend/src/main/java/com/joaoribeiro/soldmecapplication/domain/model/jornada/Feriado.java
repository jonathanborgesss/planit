package com.joaoribeiro.soldmecapplication.domain.model.jornada;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Feriado", schema = "dbo")
public class Feriado {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idFeriado")
    private Integer idFeriado;

    @Column(name = "dataFeriado", nullable = false, unique = true)
    private LocalDate dataFeriado;

    @Column(name = "descricao", nullable = false, length = 150)
    private String descricao;

    @Column(name = "abrangencia", nullable = false, length = 30)
    private String abrangencia;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo;
}
