package com.joaoribeiro.soldmecapplication.web.dto.auditoria;

import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuditoriaDTO {
    private Long id;
    private String registeredAt;
    private String actor;
    private String area;
    private String action;
    private String operation;
    private String entity;
    private String affectedId;
    private String previousValues;
    private String newValues;
    private String details;
    private String tipoAtor;
    private String origem;
    private Integer idDispositivo;
    private DetalheTecnicoDTO detalheTecnico;

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DetalheTecnicoDTO {
        private String payloadRequisicao;
        private String snapshotAntes;
        private String snapshotDepois;
        private String ipOrigem;
        private String userAgent;
    }
}
