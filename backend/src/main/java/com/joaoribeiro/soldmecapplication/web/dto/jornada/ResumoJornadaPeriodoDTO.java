package com.joaoribeiro.soldmecapplication.web.dto.jornada;

import lombok.*;

import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResumoJornadaPeriodoDTO {
    private Integer idFuncionario;
    private String employeeName;
    private LocalDate startDate;
    private LocalDate endDate;
    private Double totalPlannedHours;
    private Double totalWorkedHours;
    private Double totalOvertimeHours;
    private Double hourlyRate;
    private Double estimatedCost;
    private List<EscalaDiaDTO> days;
}
