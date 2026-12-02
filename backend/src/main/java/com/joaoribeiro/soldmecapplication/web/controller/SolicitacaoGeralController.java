package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.PermissaoService;
import com.joaoribeiro.soldmecapplication.application.service.SolicitacaoGeralService;
import com.joaoribeiro.soldmecapplication.infrastructure.security.AuthenticatedUserProvider;
import com.joaoribeiro.soldmecapplication.web.dto.solicitacao.SolicitacaoGeralDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/* Controller de solicitacoes gerais e chamados entre colaboradores e gestao */
@RestController
@RequiredArgsConstructor
@RequestMapping("/solicitacoes-gerais")
@Tag(name = "Solicitações Gerais", description = "Gestão de chamados e conversas gerais entre equipe e gestores")
public class SolicitacaoGeralController {

    private final SolicitacaoGeralService solicitacaoService;
    private final PermissaoService permissaoService;
    private final AuthenticatedUserProvider authProvider;

    // Retorna solicitacoes de acordo com perfil do usuario
    @Operation(summary = "Listar solicitações gerais", description = "Retorna chamados próprios ou todos caso seja gestor")
    @GetMapping
    public ResponseEntity<List<SolicitacaoGeralDTO>> listar() {
        boolean isGestor = permissaoService.possuiPermissao("solicitacoes.verTodas", null);
        Integer idFunc = authProvider.getIdFuncionarioAutenticado().orElse(0);

        if (!isGestor) {
            permissaoService.validarPermissao("solicitacoes.verProprias", idFunc);
        }

        return ResponseEntity.ok(solicitacaoService.listar(idFunc, isGestor));
    }

    // Consulta solicitacao especifica com historico de mensagens
    @Operation(summary = "Consultar solicitação", description = "Retorna detalhes e mensagens do chamado")
    @GetMapping("/{id}")
    public ResponseEntity<SolicitacaoGeralDTO> buscarPorId(@PathVariable Integer id) {
        boolean isGestor = permissaoService.possuiPermissao("solicitacoes.verTodas", null);
        Integer idFunc = authProvider.getIdFuncionarioAutenticado().orElse(0);
        return ResponseEntity.ok(solicitacaoService.buscarPorId(id, idFunc, isGestor));
    }

    // Cria nova solicitacao geral
    @Operation(summary = "Criar solicitação", description = "Abre um novo chamado com mensagem inicial")
    @PostMapping
    public ResponseEntity<SolicitacaoGeralDTO> criar(@RequestBody NovaSolicitacaoDTO dto) {
        permissaoService.validarPermissao("solicitacoes.criar", null);
        Integer idFunc = authProvider.getIdFuncionarioAutenticado().orElse(0);
        return ResponseEntity.status(HttpStatus.CREATED).body(
                solicitacaoService.criar(idFunc, dto.getAssunto(), dto.getDescricao())
        );
    }

    // Envia nova mensagem na conversa do chamado
    @Operation(summary = "Enviar mensagem", description = "Adiciona mensagem à conversa da solicitação")
    @PostMapping("/{id}/mensagens")
    public ResponseEntity<Void> enviarMensagem(
            @PathVariable Integer id,
            @RequestBody NovaMensagemDTO dto
    ) {
        boolean isGestor = permissaoService.possuiPermissao("solicitacoes.responder", null);
        Integer idFunc = authProvider.getIdFuncionarioAutenticado().orElse(0);
        String papel = isGestor ? "GESTOR" : "SOLICITANTE";

        solicitacaoService.enviarMensagem(id, idFunc, papel, dto.getTexto());
        return ResponseEntity.ok().build();
    }

    // Atualiza status e resposta final do chamado
    @Operation(summary = "Atualizar status da solicitação", description = "Gestor conclui ou recusa a solicitação com parecer")
    @PutMapping("/{id}/status")
    public ResponseEntity<Void> alterarStatus(
            @PathVariable Integer id,
            @RequestBody StatusDTO dto
    ) {
        permissaoService.validarPermissao("solicitacoes.responder", null);
        Integer idFunc = authProvider.getIdFuncionarioAutenticado().orElse(0);

        solicitacaoService.alterarStatus(id, dto.getStatus(), dto.getResposta(), idFunc);
        return ResponseEntity.ok().build();
    }

    @Getter
    @Setter
    public static class NovaSolicitacaoDTO {
        private String assunto;
        private String descricao;
    }

    @Getter
    @Setter
    public static class NovaMensagemDTO {
        private String texto;
    }

    @Getter
    @Setter
    public static class StatusDTO {
        private String status;
        private String resposta;
    }
}
