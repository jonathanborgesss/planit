package com.joaoribeiro.soldmecapplication.domain.model.permissao;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "FuncionarioPermissao", schema = "dbo")
public class FuncionarioPermissao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idFuncionarioPermissao")
    private Integer idFuncionarioPermissao;

    @Column(name = "idFuncionario", nullable = false)
    private Integer idFuncionario;

    @Column(name = "idPermissao", nullable = false)
    private Integer idPermissao;

    @Column(name = "concedida", nullable = false)
    private Boolean concedida;
}
