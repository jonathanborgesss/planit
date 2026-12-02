package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.CompromissoService;
import com.joaoribeiro.soldmecapplication.application.service.PermissaoService;
import com.joaoribeiro.soldmecapplication.infrastructure.security.AuthenticatedUserProvider;
import com.joaoribeiro.soldmecapplication.web.dto.cronograma.CompromissoDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.List;

/* Controller de cronograma e reunioes integrados ao banco de dados */
@RestController
@RequiredArgsConstructor
@RequestMapping("/cronograma")
@Tag(name = "Cronograma", description = "Gestão de eventos, reuniões e cronograma corporativo")
public class CompromissoController {

    private final CompromissoService compromissoService;
    private final PermissaoService permissaoService;
    private final AuthenticatedUserProvider authProvider;

    // Retorna compromissos no periodo conforme escopo do usuario
    @Operation(summary = "Listar compromissos", description = "Retorna compromissos onde participa ou todos caso gestor")
    @GetMapping
    public ResponseEntity<List<CompromissoDTO>> listar(
            @RequestParam(value = "inicio", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime inicio,
            @RequestParam(value = "fim", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fim
    ) {
        boolean isGestor = permissaoService.possuiPermissao("cronograma.verTodos", null);
        Integer idFunc = authProvider.getIdFuncionarioAutenticado().orElse(0);

        if (!isGestor) {
            permissaoService.validarPermissao("cronograma.verProprio", idFunc);
        }

        return ResponseEntity.ok(compromissoService.listar(inicio, fim, idFunc, isGestor));
    }

    // Consulta compromisso por id
    @Operation(summary = "Consultar compromisso", description = "Retorna detalhes e participantes do compromisso")
    @GetMapping("/{id}")
    public ResponseEntity<CompromissoDTO> buscarPorId(@PathVariable Integer id) {
        return ResponseEntity.ok(compromissoService.buscarPorId(id));
    }

    // Cria novo compromisso com participantes
    @Operation(summary = "Criar compromisso", description = "Agenda reunião ou evento no cronograma com participantes")
    @PostMapping
    public ResponseEntity<CompromissoDTO> criar(
            @RequestBody CompromissoDTO dto,
            Principal principal
    ) {
        permissaoService.validarPermissao("cronograma.gerenciar", null);
        Integer idFunc = authProvider.getIdFuncionarioAutenticado().orElse(null);
        CompromissoDTO criado = compromissoService.criar(
                dto,
                principal != null ? principal.getName() : "GESTOR",
                idFunc
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(criado);
    }

    // Atualiza compromisso existente
    @Operation(summary = "Atualizar compromisso", description = "Altera título, horários ou participantes do compromisso")
    @PutMapping("/{id}")
    public ResponseEntity<CompromissoDTO> atualizar(
            @PathVariable Integer id,
            @RequestBody CompromissoDTO dto,
            Principal principal
    ) {
        permissaoService.validarPermissao("cronograma.gerenciar", null);
        return ResponseEntity.ok(compromissoService.atualizar(
                id,
                dto,
                principal != null ? principal.getName() : "GESTOR"
        ));
    }

    // Cancela o compromisso
    @Operation(summary = "Cancelar compromisso", description = "Cancela o compromisso registrando o motivo")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelar(
            @PathVariable Integer id,
            @RequestBody(required = false) CancelarDTO dto,
            Principal principal
    ) {
        permissaoService.validarPermissao("cronograma.gerenciar", null);
        compromissoService.cancelar(
                id,
                dto != null ? dto.getMotivo() : null,
                principal != null ? principal.getName() : "GESTOR"
        );
        return ResponseEntity.noContent().build();
    }

    @Getter
    @Setter
    public static class CancelarDTO {
        private String motivo;
    }
}
