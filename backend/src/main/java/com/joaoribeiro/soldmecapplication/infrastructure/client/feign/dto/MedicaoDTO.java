package com.joaoribeiro.soldmecapplication.infrastructure.client.feign.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class MedicaoDTO {
    @JsonProperty("ID")
    private Long id;

    @JsonProperty("Região")
    private String regiao;

    @JsonProperty("ID Local")
    private String idLocal;

    @JsonProperty("Local")
    private String local;

    @JsonProperty("LI")
    private String li;

    @JsonProperty("TAG")
    private String tag;

    @JsonProperty("Tipo")
    private String tipo;

    @JsonProperty("Valor")
    private String valor;

    @JsonProperty("Data")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime data;

    @JsonProperty("Observações")
    private String observacoes;

    @JsonProperty("Criador")
    private String criador;

    @JsonProperty("Data de Criação")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime dataDeCriacao;

    @JsonProperty("Troca de Medidor")
    private String trocaDeMedidor;

    @JsonProperty("Litros")
    private String litros;

    @JsonProperty("R$ por litro")
    private String precoPorLitro;

    @JsonProperty("Combustível")
    private String combustivel;

    @JsonProperty("Observação Abastecimento")
    private String observacaoAbastecimento;

    @JsonProperty("Requisição")
    private String requisicao;

    @JsonProperty("Local de Estoque")
    private String localDeEstoque;
}
