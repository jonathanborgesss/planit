package com.joaoribeiro.soldmecapplication.domain.model.permissao;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "PerfilPermissao", schema = "dbo")
public class PerfilPermissao {

    @EmbeddedId
    private PerfilPermissaoId id;

    @Column(name = "concedido", nullable = false)
    private Boolean concedido;
}
