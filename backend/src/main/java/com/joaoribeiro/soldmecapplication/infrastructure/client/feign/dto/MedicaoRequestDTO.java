package com.joaoribeiro.soldmecapplication.infrastructure.client.feign.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class MedicaoRequestDTO {

    @JsonProperty("token")
    private String token;

    @JsonProperty("data_inicio")
    private String dataInicio;
}
