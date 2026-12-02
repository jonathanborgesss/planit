package com.joaoribeiro.soldmecapplication.domain.model.auditoria;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "LogAuditoria", schema = "dbo")
public class LogAuditoria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idLogAuditoria")
    private Long idLogAuditoria;

    @Column(name = "idEmpresa", nullable = false)
    private Integer idEmpresa;

    @Column(name = "atorIdentificador", nullable = false, length = 200)
    private String atorIdentificador;

    @Column(name = "idArea", nullable = false)
    private Integer idArea;

    @Column(name = "acao", nullable = false, length = 510)
    private String acao;

    @Column(name = "tipoOperacao", length = 50)
    private String tipoOperacao;

    @Column(name = "entidade", length = 100)
    private String entidade;

    @Column(name = "idRegistroAfetado", length = 100)
    private String idRegistroAfetado;

    @Column(name = "valoresAnteriores", columnDefinition = "NVARCHAR(MAX)")
    private String valoresAnteriores;

    @Column(name = "valoresPosteriores", columnDefinition = "NVARCHAR(MAX)")
    private String valoresPosteriores;

    @Column(name = "detalhes", columnDefinition = "NVARCHAR(MAX)")
    private String detalhes;

    @Column(name = "tipoAtor", length = 50)
    private String tipoAtor;

    @Column(name = "origem", length = 50)
    private String origem;

    @Column(name = "idFuncionarioAtor")
    private Integer idFuncionarioAtor;

    @Column(name = "idDispositivo")
    private Integer idDispositivo;

    @Column(name = "registradoEm", nullable = false)
    private LocalDateTime registradoEm;
}
