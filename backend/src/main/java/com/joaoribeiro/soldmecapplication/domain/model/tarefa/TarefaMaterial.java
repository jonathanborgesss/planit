package com.joaoribeiro.soldmecapplication.domain.model.tarefa;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "TarefaMaterial", schema = "dbo")
public class TarefaMaterial {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idTarefaMaterial")
    private Integer idTarefaMaterial;

    @Column(name = "idTarefa", nullable = false)
    private Integer idTarefa;

    @Column(name = "idMaterial", nullable = false)
    private Integer idMaterial;

    @Column(name = "quantidadeNecessaria", nullable = false)
    private Integer quantidadeNecessaria;
}
