package com.joaoribeiro.soldmecapplication.domain.model.departamento;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Departamento", schema = "dbo")
public class Departamento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idDepartamento")
    private Integer idDepartamento;

    @Column(name = "idEmpresa", nullable = false)
    private Integer idEmpresa;

    @Column(name = "nomeDepartamento", nullable = false, length = 80)
    private String nomeDepartamento;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo;

    @Column(name = "dataCadastro", nullable = false)
    private LocalDateTime dataCadastro;
}
