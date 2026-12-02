package com.joaoribeiro.soldmecapplication.domain.model.cronograma;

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
public class CompromissoParticipanteId implements Serializable {

    @Column(name = "idCompromisso")
    private Integer idCompromisso;

    @Column(name = "idFuncionario")
    private Integer idFuncionario;
}
