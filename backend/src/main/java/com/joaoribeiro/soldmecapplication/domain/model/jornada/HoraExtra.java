package com.joaoribeiro.soldmecapplication.domain.model.jornada;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "HoraExtra", schema = "dbo")
public class HoraExtra {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idHoraExtra")
    private Integer idHoraExtra;

    @Column(name = "idFuncionario", nullable = false)
    private Integer idFuncionario;

    @Column(name = "dataExtra", nullable = false)
    private LocalDate dataExtra;

    @Column(name = "minutos", nullable = false)
    private Integer minutos;

    @Column(name = "origem", nullable = false, length = 30)
    private String origem;

    @Column(name = "motivo", nullable = false, length = 300)
    private String motivo;

    @Column(name = "adicionalPercentual", nullable = false)
    private BigDecimal adicionalPercentual;

    @Column(name = "idAprovador")
    private Integer idAprovador;

    @Column(name = "aprovadoEm")
    private LocalDateTime aprovadoEm;

    @Column(name = "autor", nullable = false, length = 100)
    private String autor;

    @Column(name = "dataCriacao", nullable = false)
    private LocalDateTime dataCriacao;
}
