package com.joaoribeiro.soldmecapplication.web.dto.estoque;

import lombok.*;

import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RemessaDetalheDTO {
    private Integer idRemessaEstoque;
    private String cnpj;
    private String fornecedor;
    private String numeroNota;
    private String serieNota;
    private String chaveAcesso;
    private String dataEntrada;
    private String autor;
    private Boolean estornado;
    private String dataEstorno;
    private String motivoEstorno;
    private String estornadoPor;
    private List<ItemRemessaDTO> itens;
}
