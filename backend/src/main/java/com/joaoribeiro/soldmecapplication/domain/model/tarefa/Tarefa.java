package com.joaoribeiro.soldmecapplication.domain.model.tarefa;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Tarefa", schema = "dbo")
public class Tarefa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idTarefa")
    private Integer idTarefa;

    @Column(name = "idEmpresa", nullable = false)
    private Integer idEmpresa;

    @Column(name = "codigoTarefa", nullable = false, length = 60)
    private String codigoTarefa;

    @Column(name = "titulo", nullable = false, length = 300)
    private String titulo;

    @Column(name = "descricao", nullable = false, columnDefinition = "NVARCHAR(MAX)")
    private String descricao;

    @Column(name = "idFuncionario", nullable = false)
    private Integer idFuncionario;

    @Column(name = "idDispositivo")
    private Integer idDispositivo;

    @Column(name = "idPrioridade", nullable = false)
    private Integer idPrioridade;

    @Column(name = "idStatus", nullable = false)
    private Integer idStatus;

    @Column(name = "dataProgramada", nullable = false)
    private LocalDate dataProgramada;

    @Column(name = "horaInicioPrevista", nullable = false)
    private LocalTime horaInicioPrevista;

    @Column(name = "horaFimPrevista")
    private LocalTime horaFimPrevista;

    @Column(name = "dataFimPrevista")
    private LocalDate dataFimPrevista;

    @Column(name = "fimPrevisto")
    private LocalDateTime fimPrevisto;

    @Column(name = "localizacaoPosto", nullable = false, length = 200)
    private String localizacaoPosto;

    @Column(name = "tempoDecorridoMs", nullable = false)
    private Long tempoDecorridoMs;

    @Column(name = "iniciadoEm")
    private LocalDateTime iniciadoEm;

    @Column(name = "concluidoEm")
    private LocalDateTime concluidoEm;

    @Column(name = "dataCriacao", nullable = false)
    private LocalDateTime dataCriacao;

    @Column(name = "tentativasEnvio", nullable = false)
    private Integer tentativasEnvio;

    @Column(name = "ultimoEnvio")
    private LocalDateTime ultimoEnvio;

    @Column(name = "confirmadoEm")
    private LocalDateTime confirmadoEm;

    @Column(name = "mensagemErro", length = 500)
    private String mensagemErro;
}
