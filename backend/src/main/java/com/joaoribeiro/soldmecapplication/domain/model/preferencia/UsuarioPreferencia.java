package com.joaoribeiro.soldmecapplication.domain.model.preferencia;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@IdClass(UsuarioPreferenciaId.class)
@Table(name = "UsuarioPreferencia", schema = "dbo")
public class UsuarioPreferencia {

    @Id
    @Column(name = "idUsuario")
    private Integer idUsuario;

    @Id
    @Column(name = "chave", length = 50)
    private String chave;

    @Column(name = "valor", nullable = false, length = 255)
    private String valor;
}
