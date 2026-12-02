package com.joaoribeiro.soldmecapplication.domain.model.jornada;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Ferias", schema = "dbo")
public class Ferias {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idFerias")
    private Integer idFerias;

    @Column(name = "idFuncionario", nullable = false)
    private Integer idFuncionario;

    @Column(name = "dataInicio", nullable = false)
    private LocalDate dataInicio;

    @Column(name = "dataFim", nullable = false)
    private LocalDate dataFim;

    @Column(name = "remunerada", nullable = false)
    private Boolean remunerada;

    @Column(name = "cancelada", nullable = false)
    private Boolean cancelada;

    @Column(name = "motivoCancelamento", length = 300)
    private String motivoCancelamento;

    @Column(name = "autor", nullable = false, length = 100)
    private String autor;

    @Column(name = "idAutor")
    private Integer idAutor;

    @Column(name = "dataCriacao", nullable = false)
    private LocalDateTime dataCriacao;
}
