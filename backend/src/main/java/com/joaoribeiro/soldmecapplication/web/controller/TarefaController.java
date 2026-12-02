package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.PermissaoService;
import com.joaoribeiro.soldmecapplication.application.service.TarefaService;
import com.joaoribeiro.soldmecapplication.domain.model.tarefa.MotivoPausa;
import com.joaoribeiro.soldmecapplication.domain.model.tarefa.TarefaPausa;
import com.joaoribeiro.soldmecapplication.infrastructure.security.AuthenticatedUserProvider;
import com.joaoribeiro.soldmecapplication.web.dto.tarefa.TarefaDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/* Controller de tarefas pausas e fila de execucao */
@RestController
@RequiredArgsConstructor
@RequestMapping("/tarefas")
@Tag(name = "Tarefas", description = "Operações completas de tarefas integradas ao banco de dados e fila USB")
public class TarefaController {

    private final TarefaService tarefaService;
    private final PermissaoService permissaoService;
    private final AuthenticatedUserProvider authProvider;

    // Retorna tarefas conforme escopo de permissao do usuario
    @Operation(summary = "Listar todas as tarefas", description = "Retorna a listagem de tarefas com funcionários e materiais vinculados")
    @GetMapping
    public ResponseEntity<List<TarefaDTO>> listarTodas() {
        if (permissaoService.possuiPermissao("tarefas.verTodas", null)) {
            return ResponseEntity.ok(tarefaService.listarTodas());
        }

        permissaoService.validarPermissao("tarefas.verProprias", null);
        Integer idFunc = authProvider.getIdFuncionarioAutenticado().orElse(0);
        return ResponseEntity.ok(tarefaService.listarPorFuncionario(idFunc));
    }

    // Consulta tarefa por identificador validando escopo de permissao
    @Operation(summary = "Consultar tarefa por ID ou código", description = "Retorna detalhes e histórico da tarefa")
    @GetMapping("/{idOuCodigo}")
    public ResponseEntity<TarefaDTO> buscarPorId(@PathVariable("idOuCodigo") String idOuCodigo) {
        TarefaDTO dto = tarefaService.buscarPorIdOuCodigo(idOuCodigo);
        permissaoService.validarPermissao("tarefas.verProprias", dto.getIdFuncionario());
        return ResponseEntity.ok(dto);
    }

    // Cadastra nova tarefa com validacao de previsao de termino
    @Operation(summary = "Cadastrar nova tarefa", description = "Persiste a tarefa no banco e a insere na fila de envio do ESP32")
    @PostMapping
    public ResponseEntity<TarefaDTO> cadastrar(@RequestBody TarefaDTO dto) {
        permissaoService.validarPermissao("tarefas.criar", null);
        return ResponseEntity.status(HttpStatus.CREATED).body(tarefaService.cadastrar(dto));
    }

    // Atualiza dados ou estado da tarefa
    @Operation(summary = "Atualizar tarefa", description = "Atualiza os dados de uma tarefa existente")
    @PutMapping("/{idOuCodigo}")
    public ResponseEntity<TarefaDTO> atualizar(
            @PathVariable("idOuCodigo") String idOuCodigo,
            @RequestBody TarefaDTO dto
    ) {
        TarefaDTO existente = tarefaService.buscarPorIdOuCodigo(idOuCodigo);
        // Validar permissao apropriada
        if (dto.getTitle() != null || dto.getMaterialIds() != null || dto.getMateriais() != null) {
            permissaoService.validarPermissao("tarefas.editar", existente.getIdFuncionario());
        } else {
            permissaoService.validarPermissao("tarefas.alterarEstadoProprias", existente.getIdFuncionario());
        }
        return ResponseEntity.ok(tarefaService.atualizar(idOuCodigo, dto));
    }

    // Cancela tarefa ativa
    @Operation(summary = "Cancelar tarefa", description = "Cancela a tarefa respeitando as regras de estado")
    @DeleteMapping("/{idOuCodigo}")
    public ResponseEntity<Void> cancelar(@PathVariable("idOuCodigo") String idOuCodigo) {
        permissaoService.validarPermissao("tarefas.excluir", null);
        tarefaService.cancelarOuExcluir(idOuCodigo);
        return ResponseEntity.noContent().build();
    }

    // Retorna catalogo de motivos de pausa ativos
    @Operation(summary = "Listar motivos de pausa", description = "Retorna o catálogo de motivos para pausa de tarefas")
    @GetMapping("/motivos-pausa")
    public ResponseEntity<List<MotivoPausa>> listarMotivosPausa() {
        return ResponseEntity.ok(tarefaService.listarMotivosPausa());
    }

    // Pausa a tarefa exigindo motivo obrigatorio
    @Operation(summary = "Pausar tarefa", description = "Pausa a execução da tarefa informando o motivo obrigatório")
    @PostMapping("/{idOuCodigo}/pausar")
    public ResponseEntity<Void> pausar(
            @PathVariable("idOuCodigo") String idOuCodigo,
            @RequestBody PausaDTO dto
    ) {
        TarefaDTO t = tarefaService.buscarPorIdOuCodigo(idOuCodigo);
        permissaoService.validarPermissao("tarefas.alterarEstadoProprias", t.getIdFuncionario());
        tarefaService.pausarTarefa(
                t.getIdTarefa(),
                dto != null ? dto.getIdMotivoPausa() : null,
                dto != null ? dto.getDetalhes() : null,
                "WEB",
                null
        );
        return ResponseEntity.ok().build();
    }

    // Retoma a execucao da tarefa pausada
    @Operation(summary = "Retomar tarefa", description = "Retoma a execução da tarefa pausada")
    @PostMapping("/{idOuCodigo}/retomar")
    public ResponseEntity<Void> retomar(@PathVariable("idOuCodigo") String idOuCodigo) {
        TarefaDTO t = tarefaService.buscarPorIdOuCodigo(idOuCodigo);
        permissaoService.validarPermissao("tarefas.alterarEstadoProprias", t.getIdFuncionario());
        tarefaService.retomarTarefa(t.getIdTarefa(), "WEB");
        return ResponseEntity.ok().build();
    }

    // Retorna historico de pausas registradas na tarefa
    @Operation(summary = "Listar pausas da tarefa", description = "Retorna o histórico de pausas registradas para a tarefa")
    @GetMapping("/{idOuCodigo}/pausas")
    public ResponseEntity<List<TarefaPausa>> listarPausas(@PathVariable("idOuCodigo") String idOuCodigo) {
        TarefaDTO t = tarefaService.buscarPorIdOuCodigo(idOuCodigo);
        permissaoService.validarPermissao("tarefas.verProprias", t.getIdFuncionario());
        return ResponseEntity.ok(tarefaService.listarPausasDaTarefa(t.getIdTarefa()));
    }

    @Getter
    @Setter
    public static class PausaDTO {
        private Integer idMotivoPausa;
        private String detalhes;
    }
}
