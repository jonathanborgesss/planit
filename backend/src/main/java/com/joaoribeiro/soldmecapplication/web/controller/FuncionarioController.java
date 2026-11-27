package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.FuncionarioService;
import com.joaoribeiro.soldmecapplication.web.dto.funcionario.FuncionarioDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/funcionarios")
@Tag(name = "Funcionários", description = "Operações completas de CRUD de funcionários persistidos no SQL Server")
public class FuncionarioController {

    private final FuncionarioService funcionarioService;

    @Operation(summary = "Listar todos os funcionários", description = "Retorna todos os funcionários cadastrados no banco de dados")
    @GetMapping
    public ResponseEntity<List<FuncionarioDTO>> listarTodos() {
        return ResponseEntity.ok(funcionarioService.listarTodos());
    }

    @Operation(summary = "Consultar funcionário por ID ou matrícula", description = "Retorna detalhes de um funcionário específico")
    @GetMapping("/{idOuMatricula}")
    public ResponseEntity<FuncionarioDTO> buscarPorId(@PathVariable("idOuMatricula") String idOuMatricula) {
        return ResponseEntity.ok(funcionarioService.buscarPorIdOuMatricula(idOuMatricula));
    }

    @Operation(summary = "Cadastrar novo funcionário", description = "Cria um novo funcionário e persiste no banco de dados")
    @PostMapping
    public ResponseEntity<FuncionarioDTO> cadastrar(@RequestBody FuncionarioDTO dto) {
        FuncionarioDTO criado = funcionarioService.cadastrar(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(criado);
    }

    @Operation(summary = "Atualizar funcionário existente", description = "Atualiza os dados de um funcionário no banco de dados")
    @PutMapping("/{idOuMatricula}")
    public ResponseEntity<FuncionarioDTO> atualizar(
            @PathVariable("idOuMatricula") String idOuMatricula,
            @RequestBody FuncionarioDTO dto
    ) {
        return ResponseEntity.ok(funcionarioService.atualizar(idOuMatricula, dto));
    }

    @Operation(summary = "Excluir ou desativar funcionário", description = "Desativa o funcionário caso não tenha tarefas ativas")
    @DeleteMapping("/{idOuMatricula}")
    public ResponseEntity<Void> excluir(@PathVariable("idOuMatricula") String idOuMatricula) {
        funcionarioService.excluirOuDesativar(idOuMatricula);
        return ResponseEntity.noContent().build();
    }
}
