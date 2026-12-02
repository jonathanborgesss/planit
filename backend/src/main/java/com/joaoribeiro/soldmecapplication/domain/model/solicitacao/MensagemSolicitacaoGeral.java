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
@Table(name = "MensagemSolicitacaoGeral", schema = "dbo")
public class MensagemSolicitacaoGeral {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idMensagemSolicitacaoGeral")
    private Integer idMensagemSolicitacaoGeral;

    @Column(name = "idSolicitacaoGeral", nullable = false)
    private Integer idSolicitacaoGeral;

    @Column(name = "idAutor", nullable = false)
    private Integer idAutor;

    @Column(name = "papelAutor", nullable = false, length = 30)
    private String papelAutor; // SOLICITANTE, GESTOR, SISTEMA

    @Column(name = "texto", nullable = false, columnDefinition = "NVARCHAR(MAX)")
    private String texto;

    @Column(name = "dataEnvio", nullable = false)
    private LocalDateTime dataEnvio;
}
