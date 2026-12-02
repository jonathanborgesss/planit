package com.joaoribeiro.soldmecapplication.domain.model.solicitacao;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "SolicitacaoGeral", schema = "dbo")
public class SolicitacaoGeral {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idSolicitacaoGeral")
    private Integer idSolicitacaoGeral;

    @Column(name = "idSolicitante", nullable = false)
    private Integer idSolicitante;

    @Column(name = "assunto", nullable = false, length = 200)
    private String assunto;

    @Column(name = "descricao", nullable = false, columnDefinition = "NVARCHAR(MAX)")
    private String descricao;

    @Column(name = "status", nullable = false, length = 30)
    private String status; // ABERTA, EM_ANALISE, CONCLUIDA, RECUSADA

    @Column(name = "dataCriacao", nullable = false)
    private LocalDateTime dataCriacao;

    @Column(name = "dataConclusao")
    private LocalDateTime dataConclusao;

    @Column(name = "idConcluidoPor")
    private Integer idConcluidoPor;

    @Column(name = "respostaConclusao", columnDefinition = "NVARCHAR(MAX)")
    private String respostaConclusao;
}
