package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.PermissaoService;
import com.joaoribeiro.soldmecapplication.application.service.RemessaEstoqueService;
import com.joaoribeiro.soldmecapplication.domain.model.estoque.MovimentacaoEstoque;
import com.joaoribeiro.soldmecapplication.web.dto.estoque.CadastroRemessaDTO;
import com.joaoribeiro.soldmecapplication.web.dto.estoque.MaterialTarefaStatusDTO;
import com.joaoribeiro.soldmecapplication.web.dto.estoque.RemessaDetalheDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

/* Controller de remessas NFe estoque contabil e materiais por tarefa */
@RestController
@RequiredArgsConstructor
@RequestMapping("")
@Tag(name = "Estoque e Remessas", description = "Gestão de remessas NF-e, livro contábil de movimentações e materiais de tarefas")
public class RemessaEstoqueController {

    private final RemessaEstoqueService remessaService;
    private final PermissaoService permissaoService;

    // Retorna a listagem de todas as remessas de estoque
    @Operation(summary = "Listar remessas", description = "Retorna o histórico de notas e remessas lançadas")
    @GetMapping("/remessas")
    public ResponseEntity<List<RemessaDetalheDTO>> listarRemessas() {
        permissaoService.validarPermissao("estoque.ver", null);
        return ResponseEntity.ok(remessaService.listarRemessas());
    }

    // Consulta detalhes completos de uma remessa especifica
    @Operation(summary = "Consultar remessa", description = "Retorna cabeçalho e itens de uma remessa de estoque")
    @GetMapping("/remessas/{id}")
    public ResponseEntity<RemessaDetalheDTO> buscarPorId(@PathVariable Integer id) {
        permissaoService.validarPermissao("estoque.ver", null);
        return ResponseEntity.ok(remessaService.buscarPorId(id));
    }

    // Cadastra uma nova remessa de estoque via chave NFe
    @Operation(summary = "Cadastrar remessa via NF-e", description = "Lança entrada no estoque validando chave NF-e de 44 dígitos")
    @PostMapping("/remessas")
    public ResponseEntity<RemessaDetalheDTO> cadastrarRemessa(
            @RequestBody CadastroRemessaDTO dto,
            Principal principal
    ) {
        permissaoService.validarPermissao("estoque.inserir", null);
        RemessaDetalheDTO criada = remessaService.cadastrarRemessa(
                dto,
                principal != null ? principal.getName() : "GESTOR"
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    // Estorna uma remessa de estoque revertendo os saldos
    @Operation(summary = "Estornar remessa", description = "Reverte a entrada de estoque gerando lançamentos contábeis de estorno")
    @PostMapping("/remessas/{id}/estorno")
    public ResponseEntity<Void> estornarRemessa(
            @PathVariable Integer id,
            @RequestBody EstornoDTO dto,
            Principal principal
    ) {
        permissaoService.validarPermissao("estoque.ajustar", null);
        remessaService.estornarRemessa(
                id,
                dto != null ? dto.getMotivo() : null,
                principal != null ? principal.getName() : "GESTOR"
        );
        return ResponseEntity.ok().build();
    }

    // Consulta o livro de movimentacoes de estoque com filtros
    @Operation(summary = "Listar movimentações de estoque", description = "Consulta paginada do livro de movimentações")
    @GetMapping("/remessas/movimentacoes")
    public ResponseEntity<Page<MovimentacaoEstoque>> listarMovimentacoes(
            @RequestParam(value = "idMaterial", required = false) Integer idMaterial,
            @RequestParam(value = "tipo", required = false) String tipo,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size
    ) {
        permissaoService.validarPermissao("estoque.ver", null);
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        return ResponseEntity.ok(remessaService.listarMovimentacoes(idMaterial, tipo, pageable));
    }

    // Consulta disponibilidade de materiais para uma tarefa
    @Operation(summary = "Status dos materiais da tarefa", description = "Retorna saldo em estoque, necessário e faltante para a tarefa")
    @GetMapping("/tarefas/{idTarefa}/materiais-status")
    public ResponseEntity<List<MaterialTarefaStatusDTO>> consultarMateriaisTarefa(
            @PathVariable Integer idTarefa
    ) {
        permissaoService.validarPermissao("materiais.verDasTarefas", null);
        return ResponseEntity.ok(remessaService.consultarStatusMateriaisTarefa(idTarefa));
    }

    @Getter
    @Setter
    public static class EstornoDTO {
        private String motivo;
    }
}
