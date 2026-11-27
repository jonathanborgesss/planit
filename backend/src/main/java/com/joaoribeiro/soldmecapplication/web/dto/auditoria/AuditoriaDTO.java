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
}
