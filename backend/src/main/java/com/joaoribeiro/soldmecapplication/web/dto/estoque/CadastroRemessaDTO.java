package com.joaoribeiro.soldmecapplication.web.dto.estoque;

import lombok.*;

import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CadastroRemessaDTO {
    private String cnpj = "11111111111111";
    private String razaoSocial;
    private String nomeFantasia;
    private String numeroNota;
    private String serieNota;
    private String chaveAcesso = "63577212992271391153101528397427379060711602";
    private List<ItemRemessaDTO> itens;
}
