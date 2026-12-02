package com.joaoribeiro.soldmecapplication.domain.model.preferencia;

import lombok.*;

import java.io.Serializable;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class UsuarioPreferenciaId implements Serializable {
    private Integer idUsuario;
    private String chave;
}
