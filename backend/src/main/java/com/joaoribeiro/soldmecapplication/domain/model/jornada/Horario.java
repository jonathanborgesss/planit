package com.joaoribeiro.soldmecapplication.domain.model.jornada;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Horario", schema = "dbo")
public class Horario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idHorario")
    private Integer idHorario;

    @Column(name = "idEmpresa", nullable = false)
    private Integer idEmpresa;

    @Column(name = "nome", nullable = false, length = 100)
    private String nome;

    @Column(name = "horaInicioTurno", nullable = false)
    private LocalTime horaInicioTurno;

    @Column(name = "horaInicioAlmoco", nullable = false)
    private LocalTime horaInicioAlmoco;

    @Column(name = "duracaoAlmocoMinutos", nullable = false)
    private Integer duracaoAlmocoMinutos;

    @Column(name = "horaFimTurno", nullable = false)
    private LocalTime horaFimTurno;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo;
}
