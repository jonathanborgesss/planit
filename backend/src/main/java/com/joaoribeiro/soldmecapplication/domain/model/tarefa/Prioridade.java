package com.joaoribeiro.soldmecapplication.domain.model.tarefa;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Prioridade", schema = "dbo")
public class Prioridade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idPrioridade")
    private Integer idPrioridade;

    @Column(name = "nomePrioridade", nullable = false, length = 20)
    private String nomePrioridade;

    @Column(name = "descricao", length = 100)
    private String descricao;
}
