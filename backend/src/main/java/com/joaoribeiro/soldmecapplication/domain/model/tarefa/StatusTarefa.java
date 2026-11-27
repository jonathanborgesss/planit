package com.joaoribeiro.soldmecapplication.domain.model.tarefa;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "StatusTarefa", schema = "dbo")
public class StatusTarefa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idStatus")
    private Integer idStatus;

    @Column(name = "nomeStatus", nullable = false, length = 30)
    private String nomeStatus;

    @Column(name = "descricao", length = 100)
    private String descricao;
}
