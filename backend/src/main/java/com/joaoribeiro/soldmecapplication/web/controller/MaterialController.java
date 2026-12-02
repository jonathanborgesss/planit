package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.MaterialService;
import com.joaoribeiro.soldmecapplication.web.dto.material.MaterialDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/materiais")
@Tag(name = "Materiais", description = "Operações completas de CRUD de materiais com persistência no SQL Server")
public class MaterialController {

    private final MaterialService materialService;
    private final com.joaoribeiro.soldmecapplication.application.service.PermissaoService permissaoService;

    @Operation(summary = "Listar todos os materiais", description = "Retorna os materiais cadastrados no banco de dados")
    @GetMapping
    public ResponseEntity<List<MaterialDTO>> listarTodos() {
        if (!permissaoService.possuiPermissao("estoque.ver", null) &&
            !permissaoService.possuiPermissao("materiais.verDasTarefas", null)) {
            throw new org.springframework.security.access.AccessDeniedException("Acesso negado para listar materiais.");
        }
        return ResponseEntity.ok(materialService.listarTodos());
    }

    @Operation(summary = "Consultar material por ID ou código", description = "Retorna informações detalhadas de um material específico")
    @GetMapping("/{idOuCodigo}")
    public ResponseEntity<MaterialDTO> buscarPorId(@PathVariable("idOuCodigo") String idOuCodigo) {
        if (!permissaoService.possuiPermissao("estoque.ver", null) &&
            !permissaoService.possuiPermissao("materiais.verDasTarefas", null)) {
            throw new org.springframework.security.access.AccessDeniedException("Acesso negado para consultar material.");
        }
        return ResponseEntity.ok(materialService.buscarPorIdOuCodigo(idOuCodigo));
    }

    @Operation(summary = "Cadastrar novo material", description = "Cadastra um novo material no estoque")
    @PostMapping
    public ResponseEntity<MaterialDTO> cadastrar(@RequestBody MaterialDTO dto) {
        permissaoService.validarPermissao("estoque.ajustar", null);
        return ResponseEntity.status(HttpStatus.CREATED).body(materialService.cadastrar(dto));
    }

    @Operation(summary = "Atualizar material", description = "Atualiza nome, unidade, saldos e localização do material")
    @PutMapping("/{idOuCodigo}")
    public ResponseEntity<MaterialDTO> atualizar(
            @PathVariable("idOuCodigo") String idOuCodigo,
            @RequestBody MaterialDTO dto
    ) {
        permissaoService.validarPermissao("estoque.ajustar", null);
        return ResponseEntity.ok(materialService.atualizar(idOuCodigo, dto));
    }

    @Operation(summary = "Excluir material", description = "Remove o material do banco de dados")
    @DeleteMapping("/{idOuCodigo}")
    public ResponseEntity<Void> excluir(@PathVariable("idOuCodigo") String idOuCodigo) {
        permissaoService.validarPermissao("estoque.ajustar", null);
        materialService.excluir(idOuCodigo);
        return ResponseEntity.noContent().build();
    }
}
