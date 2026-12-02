package com.joaoribeiro.soldmecapplication.web.dto.jornada;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EstadoOperacionalDTO {
    private Integer idFuncionario;
    private String employeeName;
    private Integer idEstado;
    private String estado;
    private Integer activeTaskId;
    private String activeTaskTitle;
    private LocalDateTime since;
}
