package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.TarefaService;
import com.joaoribeiro.soldmecapplication.web.dto.tarefa.TarefaDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/tarefas")
@Tag(name = "Tarefas", description = "Operações completas de tarefas integradas ao banco de dados e fila USB")
public class TarefaController {

    private final TarefaService tarefaService;

    @Operation(summary = "Listar todas as tarefas", description = "Retorna a listagem de tarefas com funcionários e materiais vinculados")
    @GetMapping
    public ResponseEntity<List<TarefaDTO>> listarTodas() {
        return ResponseEntity.ok(tarefaService.listarTodas());
    }

    @Operation(summary = "Consultar tarefa por ID ou código", description = "Retorna detalhes e histórico da tarefa")
    @GetMapping("/{idOuCodigo}")
    public ResponseEntity<TarefaDTO> buscarPorId(@PathVariable("idOuCodigo") String idOuCodigo) {
        return ResponseEntity.ok(tarefaService.buscarPorIdOuCodigo(idOuCodigo));
    }

    @Operation(summary = "Cadastrar nova tarefa", description = "Persiste a tarefa no banco e a insere na fila de envio do ESP32")
    @PostMapping
    public ResponseEntity<TarefaDTO> cadastrar(@RequestBody TarefaDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(tarefaService.cadastrar(dto));
    }

    @Operation(summary = "Atualizar tarefa", description = "Atualiza os dados de uma tarefa existente")
    @PutMapping("/{idOuCodigo}")
    public ResponseEntity<TarefaDTO> atualizar(
            @PathVariable("idOuCodigo") String idOuCodigo,
            @RequestBody TarefaDTO dto
    ) {
        return ResponseEntity.ok(tarefaService.atualizar(idOuCodigo, dto));
    }

    @Operation(summary = "Cancelar tarefa", description = "Cancela a tarefa respeitando as regras de estado")
    @DeleteMapping("/{idOuCodigo}")
    public ResponseEntity<Void> cancelar(@PathVariable("idOuCodigo") String idOuCodigo) {
        tarefaService.cancelarOuExcluir(idOuCodigo);
        return ResponseEntity.noContent().build();
    }
}
