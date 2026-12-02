package com.joaoribeiro.soldmecapplication.web.dto.jornada;

import lombok.*;

import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EscalaDiaDTO {
    private LocalDate date;
    private Integer dayOfWeek;
    private String type; // TRABALHO, FOLGA, FERIAS, EXCECAO, FERIADO
    private String description;
    private Integer idHorario;
    private String scheduleName;
    private LocalTime startTime;
    private LocalTime lunchStartTime;
    private Integer lunchDurationMinutes;
    private LocalTime endTime;
    private Integer plannedMinutes;
    private Integer overtimeMinutes;
}
