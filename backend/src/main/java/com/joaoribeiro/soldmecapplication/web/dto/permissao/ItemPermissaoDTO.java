package com.joaoribeiro.soldmecapplication.web.dto.permissao;

import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ItemPermissaoDTO {
    private Integer idPermissao;
    private String codigo;
    private String nome;
    private String modulo;
    private String descricao;
    private Boolean concedida;
    private String origem;
}
