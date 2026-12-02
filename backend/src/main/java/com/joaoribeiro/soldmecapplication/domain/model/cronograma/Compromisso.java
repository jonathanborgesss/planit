package com.joaoribeiro.soldmecapplication.domain.model.cronograma;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Compromisso", schema = "dbo")
public class Compromisso {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idCompromisso")
    private Integer idCompromisso;

    @Column(name = "titulo", nullable = false, length = 200)
    private String titulo;

    @Column(name = "descricao", columnDefinition = "NVARCHAR(MAX)")
    private String descricao;

    @Column(name = "inicio", nullable = false)
    private LocalDateTime inicio;

    @Column(name = "fim", nullable = false)
    private LocalDateTime fim;

    @Column(name = "tipo", nullable = false, length = 50)
    private String tipo;

    @Column(name = "cancelado", nullable = false)
    private Boolean cancelado;

    @Column(name = "motivoCancelamento", length = 300)
    private String motivoCancelamento;

    @Column(name = "autor", nullable = false, length = 100)
    private String autor;

    @Column(name = "idAutor")
    private Integer idAutor;

    @Column(name = "alterador", length = 100)
    private String alterador;

    @Column(name = "dataCriacao", nullable = false)
    private LocalDateTime dataCriacao;

    @Column(name = "dataAlteracao")
    private LocalDateTime dataAlteracao;
}
