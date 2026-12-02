package com.joaoribeiro.soldmecapplication.domain.model.estoque;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "MovimentacaoEstoque", schema = "dbo")
public class MovimentacaoEstoque {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idMovimentacaoEstoque")
    private Long idMovimentacaoEstoque;

    @Column(name = "idMaterial", nullable = false)
    private Integer idMaterial;

    @Column(name = "tipo", nullable = false, length = 20)
    private String tipo; // ENTRADA, SAIDA, AJUSTE, ESTORNO

    @Column(name = "quantidade", nullable = false)
    private Integer quantidade;

    @Column(name = "saldoApos", nullable = false)
    private Integer saldoApos;

    @Column(name = "idItemRemessaEstoque")
    private Integer idItemRemessaEstoque;

    @Column(name = "idTarefa")
    private Integer idTarefa;

    @Column(name = "idSolicitacaoMaterial")
    private Integer idSolicitacaoMaterial;

    @Column(name = "motivo", nullable = false, length = 500)
    private String motivo;

    @Column(name = "autor", nullable = false, length = 100)
    private String autor;

    @Column(name = "idAutor")
    private Integer idAutor;

    @Column(name = "dataHora", nullable = false)
    private LocalDateTime dataHora;
}
