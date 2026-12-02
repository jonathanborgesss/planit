package com.joaoribeiro.soldmecapplication.web.dto.jornada;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/* DTO com resumo diario escala e estado operacional */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResumoEscalaHojeDTO {
    private EstadoOperacionalDTO estadoOperacional;
    private EscalaDiaDTO escalaHoje;
    private List<FeriadoDTO> feriadosProximos;

    /* DTO simplificado de feriados proximos */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FeriadoDTO {
        private String nome;
        private String data;
        private String tipo;
    }
}
