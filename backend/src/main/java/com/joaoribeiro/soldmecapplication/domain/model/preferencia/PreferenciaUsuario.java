package com.joaoribeiro.soldmecapplication.domain.model.preferencia;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "PreferenciaUsuario", schema = "dbo")
public class PreferenciaUsuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idPreferenciaUsuario")
    private Integer idPreferenciaUsuario;

    @Column(name = "idUsuario", nullable = false, unique = true)
    private Integer idUsuario;

    @Column(name = "modoDesenvolvedor", nullable = false)
    private Boolean modoDesenvolvedor;

    @Column(name = "tema", length = 50)
    private String tema;

    @Column(name = "dataAtualizacao", nullable = false)
    private LocalDateTime dataAtualizacao;
}
