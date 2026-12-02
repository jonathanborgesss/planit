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
@Table(name = "TarefaPausa", schema = "dbo")
public class TarefaPausa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idTarefaPausa")
    private Integer idTarefaPausa;

    @Column(name = "idTarefa", nullable = false)
    private Integer idTarefa;

    @Column(name = "idFuncionario", nullable = false)
    private Integer idFuncionario;

    @Column(name = "idMotivoPausa", nullable = false)
    private Integer idMotivoPausa;

    @Column(name = "detalhe", length = 500)
    private String detalhe;

    @Column(name = "pausadaEm", nullable = false)
    private LocalDateTime pausadaEm;

    @Column(name = "retomadaEm")
    private LocalDateTime retomadaEm;

    @Column(name = "origem", nullable = false, length = 30)
    private String origem;

    @Column(name = "idDispositivo")
    private Integer idDispositivo;
}
