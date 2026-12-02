package com.joaoribeiro.soldmecapplication.domain.model.dispositivo;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "VinculoDispositivo", schema = "dbo")
public class VinculoDispositivo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idVinculoDispositivo")
    private Integer idVinculoDispositivo;

    @Column(name = "idDispositivo", nullable = false)
    private Integer idDispositivo;

    @Column(name = "idFuncionario", nullable = false)
    private Integer idFuncionario;

    @Column(name = "dataInicio", nullable = false)
    private LocalDateTime dataInicio;

    @Column(name = "dataFim")
    private LocalDateTime dataFim;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo;
}
