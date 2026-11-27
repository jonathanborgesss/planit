package com.joaoribeiro.soldmecapplication.domain.model.usuario;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Usuario", schema = "dbo")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idUsuario")
    private Integer idUsuario;

    @Column(name = "idEmpresa", nullable = false)
    private Integer idEmpresa;

    @Column(name = "idFuncionario")
    private Integer idFuncionario;

    @Column(name = "nome", nullable = false, length = 120)
    private String nome;

    @Column(name = "email", nullable = false, length = 150)
    private String email;

    @Column(name = "senhaHash", nullable = false, length = 255)
    private String senhaHash;

    @Column(name = "idPerfil", nullable = false)
    private Integer idPerfil;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo;

    @Column(name = "dataCadastro", nullable = false)
    private LocalDateTime dataCadastro;

    public String getUsername() {
        return this.email != null ? this.email : this.nome;
    }

    public String getPassword() {
        return this.senhaHash;
    }

    public void setPassword(String password) {
        this.senhaHash = password;
    }

    public String getRole() {
        if (this.idPerfil != null && this.idPerfil == 3) return "IT_ADMIN";
        return (this.idPerfil != null && this.idPerfil == 1) ? "ADMIN" : "FUNCIONARIO";
    }

    public Long getId() {
        return this.idUsuario != null ? this.idUsuario.longValue() : null;
    }
}
