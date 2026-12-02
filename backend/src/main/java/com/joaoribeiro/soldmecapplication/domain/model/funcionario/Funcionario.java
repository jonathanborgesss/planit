package com.joaoribeiro.soldmecapplication.domain.model.funcionario;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Funcionario", schema = "dbo")
public class Funcionario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idFuncionario")
    private Integer idFuncionario;

    @Column(name = "idEmpresa", nullable = false)
    private Integer idEmpresa;

    @Column(name = "codigoMatricula", nullable = false, length = 40)
    private String codigoMatricula;

    @Column(name = "nome", nullable = false, length = 240)
    private String nome;

    @Column(name = "idCargo", nullable = false)
    private Integer idCargo;

    @Column(name = "idDepartamento", nullable = false)
    private Integer idDepartamento;

    @Column(name = "email", nullable = false, length = 300)
    private String email;

    @Column(name = "telefone", length = 50)
    private String telefone;

    @Column(name = "fotoUrl", length = 600)
    private String fotoUrl;

    @Column(name = "corTema", length = 40)
    private String corTema;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo;

    @Column(name = "pagamentoHora")
    private java.math.BigDecimal pagamentoHora;

    @Column(name = "dataDesativacao")
    private LocalDateTime dataDesativacao;

    @Column(name = "desativadoPor", length = 100)
    private String desativadoPor;

    @Column(name = "versaoPermissoes")
    private Integer versaoPermissoes;

    @Column(name = "dataCadastro", nullable = false)
    private LocalDateTime dataCadastro;
}
