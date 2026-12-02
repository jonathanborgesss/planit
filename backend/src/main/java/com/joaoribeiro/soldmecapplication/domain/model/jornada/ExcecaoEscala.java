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
@Table(name = "ExcecaoEscala", schema = "dbo")
public class ExcecaoEscala {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idExcecaoEscala")
    private Integer idExcecaoEscala;

    @Column(name = "idFuncionario", nullable = false)
    private Integer idFuncionario;

    @Column(name = "dataExcecao", nullable = false)
    private LocalDate dataExcecao;

    @Column(name = "tipoExcecao", nullable = false, length = 30)
    private String tipoExcecao;

    @Column(name = "idHorarioSubstituto")
    private Integer idHorarioSubstituto;

    @Column(name = "idExcecaoCompensacao")
    private Integer idExcecaoCompensacao;

    @Column(name = "motivo", nullable = false, length = 300)
    private String motivo;

    @Column(name = "ativa", nullable = false)
    private Boolean ativa;

    @Column(name = "criadoPor", nullable = false, length = 100)
    private String criadoPor;

    @Column(name = "idCriadoPor")
    private Integer idCriadoPor;

    @Column(name = "dataCriacao", nullable = false)
    private LocalDateTime dataCriacao;

    @Column(name = "canceladoPor", length = 100)
    private String canceladoPor;

    @Column(name = "idCanceladoPor")
    private Integer idCanceladoPor;

    @Column(name = "dataCancelamento")
    private LocalDateTime dataCancelamento;
}
