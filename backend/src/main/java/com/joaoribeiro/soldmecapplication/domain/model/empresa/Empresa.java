package com.joaoribeiro.soldmecapplication.domain.model.empresa;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Empresa", schema = "dbo")
public class Empresa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idEmpresa")
    private Integer idEmpresa;

    @Column(name = "nomeEmpresa", nullable = false, length = 150)
    private String nomeEmpresa;

    @Column(name = "cnpj", length = 20)
    private String cnpj;

    @Column(name = "dataCadastro", nullable = false)
    private LocalDateTime dataCadastro;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo;
}
