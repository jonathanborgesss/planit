package com.joaoribeiro.soldmecapplication.domain.model.material;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Material", schema = "dbo")
public class Material {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idMaterial")
    private Integer idMaterial;

    @Column(name = "idEmpresa", nullable = false)
    private Integer idEmpresa;

    @Column(name = "codigoMaterial", nullable = false, length = 40)
    private String codigoMaterial;

    @Column(name = "nome", nullable = false, length = 200)
    private String nome;

    @Column(name = "unidade", nullable = false, length = 40)
    private String unidade;

    @Column(name = "saldoEstoque", nullable = false)
    private Integer saldoEstoque;

    @Column(name = "estoqueMinimo", nullable = false)
    private Integer estoqueMinimo;

    @Column(name = "localizacaoArmazem", nullable = false, length = 100)
    private String localizacaoArmazem;

    @Column(name = "dataCadastro", nullable = false)
    private LocalDateTime dataCadastro;
}
