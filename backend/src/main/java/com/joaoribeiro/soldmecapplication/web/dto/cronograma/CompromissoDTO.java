package com.joaoribeiro.soldmecapplication.web.dto.cronograma;

import lombok.*;

import java.util.List;

/* DTO para transferencia de dados de compromissos do cronograma */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CompromissoDTO {
    private Integer id;
    private Integer idCompromisso;
    private String titulo;
    private String descricao;
    private String inicio;
    private String fim;
    private String dataInicio;
    private String dataFim;
    private String tipo;
    private Boolean cancelado;
    private String autor;
    private List<Integer> participantesIds;
    private List<String> participantesNomes;

    // Retorna id do compromisso
    public Integer getId() {
        return id != null ? id : idCompromisso;
    }

    // Retorna idCompromisso para compatibilidade
    public Integer getIdCompromisso() {
        return idCompromisso != null ? idCompromisso : id;
    }

    // Retorna inicio do evento
    public String getInicio() {
        return inicio != null ? inicio : dataInicio;
    }

    // Retorna fim do evento
    public String getFim() {
        return fim != null ? fim : dataFim;
    }

    // Retorna dataInicio para compatibilidade
    public String getDataInicio() {
        return dataInicio != null ? dataInicio : inicio;
    }

    // Retorna dataFim para compatibilidade
    public String getDataFim() {
        return dataFim != null ? dataFim : fim;
    }
}
