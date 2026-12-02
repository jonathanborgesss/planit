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
@Table(name = "HorarioFuncionario", schema = "dbo")
public class HorarioFuncionario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idHorarioFuncionario")
    private Integer idHorarioFuncionario;

    @Column(name = "idFuncionario", nullable = false)
    private Integer idFuncionario;

    @Column(name = "idHorario")
    private Integer idHorario;

    @Column(name = "diaSemana", nullable = false)
    private Integer diaSemana;

    @Column(name = "dataInicioVigencia", nullable = false)
    private LocalDate dataInicioVigencia;

    @Column(name = "dataFimVigencia")
    private LocalDate dataFimVigencia;
}
