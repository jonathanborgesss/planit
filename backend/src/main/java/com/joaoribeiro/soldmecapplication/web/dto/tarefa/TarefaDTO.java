package com.joaoribeiro.soldmecapplication.web.dto.tarefa;

import lombok.*;

import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TarefaDTO {
    private Integer idTarefa;
    private String id; // TAR-001
    private String title;
    private String description;
    private String employeeId; // FUN-001 ou ID numérico
    private Integer idFuncionario;
    private String employeeName;
    private Integer idDispositivo;
    private Integer deviceId;
    private String date; // YYYY-MM-DD
    private String time; // HH:mm
    private String endTime; // HH:mm
    private String endDate; // YYYY-MM-DD
    private String expectedEnd; // ISO datetime
    private Double cost;
    private Integer idMotivoPausa;
    private String motivoPausa;
    private String priority; // low, normal, high
    private String status; // pending, sending, sent, received, doing, paused, deferred, done, failed, cancelled
    private Integer idStatus;
    private String location;
    private List<String> materialIds; // MAT-001, MAT-002...
    private List<TarefaMaterialDTO> materiais;
    private Long elapsedMs;
    private Long pausedMs;
    private String startedAt;
    private String completedAt;
    private List<HistoricoTarefaDTO> history;
    private Integer tentativasEnvio;
    private String confirmadoEm;
    private String mensagemErro;
}
