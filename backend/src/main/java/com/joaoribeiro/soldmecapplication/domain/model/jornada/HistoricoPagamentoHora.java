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
@Table(name = "HistoricoPagamentoHora", schema = "dbo")
public class HistoricoPagamentoHora {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idHistoricoPagamentoHora")
    private Integer idHistoricoPagamentoHora;

    @Column(name = "idFuncionario", nullable = false)
    private Integer idFuncionario;

    @Column(name = "valor", nullable = false)
    private BigDecimal valor;

    @Column(name = "dataInicioVigencia", nullable = false)
    private LocalDate dataInicioVigencia;

    @Column(name = "dataFimVigencia")
    private LocalDate dataFimVigencia;

    @Column(name = "autor", nullable = false, length = 100)
    private String autor;

    @Column(name = "idAutor")
    private Integer idAutor;

    @Column(name = "motivo", nullable = false, length = 300)
    private String motivo;

    @Column(name = "dataCriacao", nullable = false)
    private LocalDateTime dataCriacao;
}
