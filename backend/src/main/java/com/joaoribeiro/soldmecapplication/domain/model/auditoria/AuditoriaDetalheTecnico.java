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
@Table(name = "AuditoriaDetalheTecnico", schema = "dbo")
public class AuditoriaDetalheTecnico {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idAuditoriaDetalheTecnico")
    private Long idAuditoriaDetalheTecnico;

    @Column(name = "idLogAuditoria", nullable = false)
    private Long idLogAuditoria;

    @Column(name = "payloadRequisicao", columnDefinition = "NVARCHAR(MAX)")
    private String payloadRequisicao;

    @Column(name = "snapshotAntes", columnDefinition = "NVARCHAR(MAX)")
    private String snapshotAntes;

    @Column(name = "snapshotDepois", columnDefinition = "NVARCHAR(MAX)")
    private String snapshotDepois;

    @Column(name = "ipOrigem", length = 50)
    private String ipOrigem;

    @Column(name = "userAgent", length = 255)
    private String userAgent;

    @Column(name = "criadoEm", nullable = false)
    private LocalDateTime criadoEm;
}
