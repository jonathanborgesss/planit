package com.joaoribeiro.soldmecapplication.domain.model.permissao;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.*;

import java.io.Serializable;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
@Embeddable
public class PerfilPermissaoId implements Serializable {

    @Column(name = "idPerfil")
    private Integer idPerfil;

    @Column(name = "idPermissao")
    private Integer idPermissao;
}
