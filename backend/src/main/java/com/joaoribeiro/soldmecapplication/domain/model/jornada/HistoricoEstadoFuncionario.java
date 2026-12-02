package com.joaoribeiro.soldmecapplication.domain.model.jornada;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "HistoricoEstadoFuncionario", schema = "dbo")
public class HistoricoEstadoFuncionario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idHistoricoEstadoFuncionario")
    private Long idHistoricoEstadoFuncionario;

    @Column(name = "idFuncionario", nullable = false)
    private Integer idFuncionario;

    @Column(name = "idEstadoAnterior")
    private Integer idEstadoAnterior;

    @Column(name = "idEstadoNovo", nullable = false)
    private Integer idEstadoNovo;

    @Column(name = "instante", nullable = false)
    private LocalDateTime instante;

    @Column(name = "origem", nullable = false, length = 30)
    private String origem;

    @Column(name = "idLogAuditoria")
    private Long idLogAuditoria;

    @Column(name = "detalhes", length = 300)
    private String detalhes;
}
