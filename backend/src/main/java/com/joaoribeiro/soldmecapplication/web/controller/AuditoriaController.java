package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.AuditoriaService;
import com.joaoribeiro.soldmecapplication.web.dto.auditoria.AuditoriaDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequiredArgsConstructor
@RequestMapping("/auditoria")
@Tag(name = "Auditoria", description = "Consulta aos registros e trilhas de auditoria gerados por Triggers e pelo Backend")
public class AuditoriaController {

    private final AuditoriaService auditoriaService;
    private final com.joaoribeiro.soldmecapplication.application.service.PermissaoService permissaoService;

    // Lista registros de auditoria com validacao de permissao
    @Operation(summary = "Listar registros de auditoria com filtros", description = "Filtros por usuário, tipo de operação, entidade e período")
    @GetMapping
    public ResponseEntity<Page<AuditoriaDTO>> listarLogs(
            @RequestParam(value = "ator", required = false) String ator,
            @RequestParam(value = "tipoOperacao", required = false) String tipoOperacao,
            @RequestParam(value = "entidade", required = false) String entidade,
            @RequestParam(value = "dataInicio", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dataInicio,
            @RequestParam(value = "dataFim", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dataFim,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size
    ) {
        // Validar permissao de auditoria
        permissaoService.validarPermissao("auditoria.ver", null);
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        return ResponseEntity.ok(auditoriaService.listarLogs(ator, tipoOperacao, entidade, dataInicio, dataFim, pageable));
    }
}
