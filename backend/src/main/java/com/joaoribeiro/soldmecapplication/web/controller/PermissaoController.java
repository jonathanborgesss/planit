package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.PermissaoService;
import com.joaoribeiro.soldmecapplication.domain.model.permissao.Permissao;
import com.joaoribeiro.soldmecapplication.infrastructure.security.AuthenticatedUserProvider;
import com.joaoribeiro.soldmecapplication.web.dto.permissao.ItemPermissaoDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

/* Controller de consulta e gestao de permissoes */
@RestController
@RequestMapping("/permissoes")
@RequiredArgsConstructor
public class PermissaoController {

    private final PermissaoService permissaoService;
    private final AuthenticatedUserProvider authProvider;

    // Retorna o catalogo com todas permissoes cadastradas
    @GetMapping("/catalogo")
    public ResponseEntity<List<Permissao>> listarCatalogo() {
        // Listar catalogo completo
        return ResponseEntity.ok(permissaoService.listarCatalogo());
    }

    // Retorna o mapa de permissoes resolvidas para o usuario logado
    @GetMapping("/minhas")
    public ResponseEntity<Map<String, Boolean>> obterMinhasPermissoes() {
        Integer idFunc = authProvider.getIdFuncionarioAutenticado().orElse(0);
        // Buscar mapa de permissoes
        return ResponseEntity.ok(permissaoService.obterMapaPermissoes(idFunc));
    }

    // Lista permissoes detalhadas de um colaborador especifico
    @GetMapping("/funcionarios/{idFuncionario}")
    public ResponseEntity<List<ItemPermissaoDTO>> listarPermissoesFuncionario(
            @PathVariable Integer idFuncionario
    ) {
        // Validar permissao de gestao
        permissaoService.validarPermissao("funcionarios.gerenciar", null);
        return ResponseEntity.ok(permissaoService.listarPermissoesFuncionario(idFuncionario));
    }

    // Atualiza concessoes e negacoes individuais de um funcionario
    @PutMapping("/funcionarios/{idFuncionario}")
    public ResponseEntity<Void> atualizarPermissoesFuncionario(
            @PathVariable Integer idFuncionario,
            @RequestBody List<ItemPermissaoDTO> permissoes,
            Principal principal
    ) {
        // Validar permissao de gestao
        permissaoService.validarPermissao("funcionarios.gerenciar", null);
        permissaoService.atualizarPermissoesFuncionario(
                idFuncionario,
                permissoes,
                principal != null ? principal.getName() : "GESTOR"
        );
        return ResponseEntity.noContent().build();
    }
}
