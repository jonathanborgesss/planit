package com.joaoribeiro.soldmecapplication.web.dto.solicitacao;

import lombok.*;

import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SolicitacaoGeralDTO {
    private Integer idSolicitacao;
    private Integer idSolicitante;
    private String nomeSolicitante;
    private String assunto;
    private String descricao;
    private String status;
    private String dataCriacao;
    private String dataConclusao;
    private String concluidoPor;
    private String respostaConclusao;
    private List<MensagemDTO> mensagens;

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MensagemDTO {
        private Integer idMensagem;
        private Integer idAutor;
        private String nomeAutor;
        private String papelAutor;
        private String texto;
        private String dataEnvio;
    }
}
