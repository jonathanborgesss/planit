package com.joaoribeiro.soldmecapplication.domain.model.tarefa;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "HistoricoTarefa", schema = "dbo")
public class HistoricoTarefa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idHistoricoTarefa")
    private Integer idHistoricoTarefa;

    @Column(name = "idTarefa", nullable = false)
    private Integer idTarefa;

    @Column(name = "origemAcao", nullable = false, length = 60)
    private String origemAcao;

    @Column(name = "statusAnterior")
    private Integer statusAnterior;

    @Column(name = "statusNovo", nullable = false)
    private Integer statusNovo;

    @Column(name = "descricaoAcao", nullable = false, length = 300)
    private String descricaoAcao;

    @Column(name = "registradoEm", nullable = false)
    private LocalDateTime registradoEm;
}
