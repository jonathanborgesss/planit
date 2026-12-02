package com.joaoribeiro.soldmecapplication.domain.model.cargo;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Cargo", schema = "dbo")
public class Cargo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idCargo")
    private Integer idCargo;

    @Column(name = "idEmpresa", nullable = false)
    private Integer idEmpresa;

    @Column(name = "nomeCargo", nullable = false, length = 80)
    private String nomeCargo;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo;

    @Column(name = "dataCadastro", nullable = false)
    private LocalDateTime dataCadastro;
}
