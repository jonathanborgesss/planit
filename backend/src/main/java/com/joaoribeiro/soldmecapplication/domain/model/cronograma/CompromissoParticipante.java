package com.joaoribeiro.soldmecapplication.domain.model.cronograma;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.*;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "CompromissoParticipante", schema = "dbo")
public class CompromissoParticipante {

    @EmbeddedId
    private CompromissoParticipanteId id;

    @Column(name = "confirmado", nullable = false)
    private Boolean confirmado;
}
