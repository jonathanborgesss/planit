package com.joaoribeiro.soldmecapplication.domain.model.permissao;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Permissao", schema = "dbo")
public class Permissao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idPermissao")
    private Integer idPermissao;

    @Column(name = "nomePermissao", nullable = false, length = 100)
    private String nomePermissao;

    @Column(name = "codigo", length = 100)
    private String codigo;

    @Column(name = "modulo", length = 50)
    private String modulo;

    @Column(name = "descricao", length = 255)
    private String descricao;
}
