package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.model.auditoria.AuditoriaDetalheTecnico;
import com.joaoribeiro.soldmecapplication.domain.model.auditoria.LogAuditoria;
import com.joaoribeiro.soldmecapplication.domain.repository.AuditoriaDetalheTecnicoRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.LogAuditoriaRepository;
import com.joaoribeiro.soldmecapplication.infrastructure.util.SecretSanitizer;
import com.joaoribeiro.soldmecapplication.web.dto.auditoria.AuditoriaDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/* Servico de registro e consulta de logs de auditoria e detalhes tecnicos */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuditoriaService {

    private final LogAuditoriaRepository logAuditoriaRepository;
    private final AuditoriaDetalheTecnicoRepository detalheTecnicoRepository;
    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    private static final String[] AREAS = {
            "Geral", "Tarefas", "Materiais", "Funcionários", "Dispositivos", "Acessos", "Perfil", "Sistema"
    };

    // Consulta paginada de logs de auditoria com filtros
    @Transactional(readOnly = true)
    public Page<AuditoriaDTO> listarLogs(
            String ator,
            String tipoOperacao,
            String entidade,
            LocalDateTime dataInicio,
            LocalDateTime dataFim,
            Pageable pageable
    ) {
        // Filtrar registros no repositorio
        Page<LogAuditoria> page = logAuditoriaRepository.findWithFilters(
                (ator != null && !ator.isBlank()) ? ator.trim() : null,
                (tipoOperacao != null && !tipoOperacao.isBlank()) ? tipoOperacao.trim() : null,
                (entidade != null && !entidade.isBlank()) ? entidade.trim() : null,
                dataInicio,
                dataFim,
                pageable
        );

        // Carregar detalhes tecnicos em lote para evitar N mais um
        List<Long> ids = page.getContent().stream().map(LogAuditoria::getIdLogAuditoria).toList();
        Map<Long, AuditoriaDetalheTecnico> detalheMap = ids.isEmpty() ? Map.of() :
                detalheTecnicoRepository.findByIdLogAuditoriaIn(ids).stream()
                        .collect(Collectors.toMap(AuditoriaDetalheTecnico::getIdLogAuditoria, d -> d, (a, b) -> a));

        return page.map(l -> toDTO(l, detalheMap.get(l.getIdLogAuditoria())));
    }

    // Converte entidade de log para DTO com detalhe em lote
    private AuditoriaDTO toDTO(LogAuditoria l, AuditoriaDetalheTecnico det) {
        String areaNome = (l.getIdArea() >= 1 && l.getIdArea() < AREAS.length) ? AREAS[l.getIdArea()] : "Sistema";

        AuditoriaDTO.DetalheTecnicoDTO detalheDTO = null;
        if (det != null) {
            detalheDTO = AuditoriaDTO.DetalheTecnicoDTO.builder()
                    .payloadRequisicao(det.getPayloadRequisicao())
                    .snapshotAntes(det.getSnapshotAntes())
                    .snapshotDepois(det.getSnapshotDepois())
                    .ipOrigem(det.getIpOrigem())
                    .userAgent(det.getUserAgent())
                    .build();
        }

        return AuditoriaDTO.builder()
                .id(l.getIdLogAuditoria())
                .registeredAt(l.getRegistradoEm() != null ? l.getRegistradoEm().toString() : "")
                .actor(l.getAtorIdentificador())
                .area(areaNome)
                .action(l.getAcao())
                .operation(l.getTipoOperacao() != null ? l.getTipoOperacao() : "SYSTEM")
                .entity(l.getEntidade() != null ? l.getEntidade() : "")
                .affectedId(l.getIdRegistroAfetado() != null ? l.getIdRegistroAfetado() : "")
                .previousValues(SecretSanitizer.sanitize(l.getValoresAnteriores()))
                .newValues(SecretSanitizer.sanitize(l.getValoresPosteriores()))
                .details(l.getDetalhes() != null ? l.getDetalhes() : "")
                .tipoAtor(l.getTipoAtor())
                .origem(l.getOrigem())
                .idDispositivo(l.getIdDispositivo())
                .detalheTecnico(detalheDTO)
                .build();
    }

    // Registra log de auditoria com assinatura basica compativel
    @Transactional
    public void registrarLog(
            String ator,
            int idArea,
            String acao,
            String tipoOperacao,
            String entidade,
            String idRegistroAfetado,
            String detalhes
    ) {
        registrarLogComOrigem(
                ator, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, detalhes,
                "Sistema", "Web", null, null
        );
    }

    // Registra log completo de auditoria com tipo de ator e origem
    @Transactional
    public Long registrarLogComOrigem(
            String ator,
            int idArea,
            String acao,
            String tipoOperacao,
            String entidade,
            String idRegistroAfetado,
            String detalhes,
            String tipoAtor,
            String origem,
            Integer idFuncionarioAtor,
            Integer idDispositivo
    ) {
        try {
            // Sanitizar texto de detalhes
            String detalhesSanitizados = SecretSanitizer.sanitize(detalhes);
            int areaValida = (idArea >= 1 && idArea <= 7) ? idArea : 7;
            Integer funcValido = (idFuncionarioAtor != null && idFuncionarioAtor > 0) ? idFuncionarioAtor : null;

            LogAuditoria logSalvo = LogAuditoria.builder()
                    .idEmpresa(1)
                    .atorIdentificador((ator != null && !ator.isBlank()) ? ator : "SISTEMA")
                    .idArea(areaValida)
                    .acao(acao)
                    .tipoOperacao(tipoOperacao)
                    .entidade(entidade)
                    .idRegistroAfetado(idRegistroAfetado)
                    .detalhes(detalhesSanitizados)
                    .tipoAtor(tipoAtor != null ? tipoAtor : "Sistema")
                    .origem(origem != null ? origem : "Web")
                    .idFuncionarioAtor(funcValido)
                    .idDispositivo(idDispositivo)
                    .registradoEm(LocalDateTime.now())
                    .build();

            // Salvar entidade no banco
            logSalvo = logAuditoriaRepository.save(logSalvo);
            return logSalvo.getIdLogAuditoria();
        } catch (Exception e) {
            log.error("Erro ao registrar log de auditoria no backend: {}", e.getMessage(), e);
            return null;
        }
    }

    // Grava detalhe tecnico e snapshots atrelados a um log de auditoria
    @Transactional
    public void registrarDetalheTecnico(
            Long idLogAuditoria,
            String payload,
            String antes,
            String depois,
            String ip,
            String userAgent
    ) {
        if (idLogAuditoria == null) {
            return;
        }

        try {
            // Sanitizar dados sensiveis
            AuditoriaDetalheTecnico detalhe = AuditoriaDetalheTecnico.builder()
                    .idLogAuditoria(idLogAuditoria)
                    .payloadRequisicao(SecretSanitizer.sanitize(payload))
                    .snapshotAntes(SecretSanitizer.sanitize(antes))
                    .snapshotDepois(SecretSanitizer.sanitize(depois))
                    .ipOrigem(ip)
                    .userAgent(userAgent)
                    .criadoEm(LocalDateTime.now())
                    .build();

            // Persistir detalhes tecnicos
            detalheTecnicoRepository.save(detalhe);
        } catch (Exception e) {
            log.error("Erro ao registrar detalhe tecnico da auditoria: {}", e.getMessage(), e);
        }
    }

    // Converte entidade de log para DTO com protecao de segredos
    private AuditoriaDTO toDTO(LogAuditoria l) {
        String areaNome = (l.getIdArea() >= 1 && l.getIdArea() < AREAS.length) ? AREAS[l.getIdArea()] : "Sistema";

        AuditoriaDTO.DetalheTecnicoDTO detalheDTO = null;
        var optDetalhe = detalheTecnicoRepository.findByIdLogAuditoria(l.getIdLogAuditoria());
        if (optDetalhe.isPresent()) {
            var det = optDetalhe.get();
            detalheDTO = AuditoriaDTO.DetalheTecnicoDTO.builder()
                    .payloadRequisicao(det.getPayloadRequisicao())
                    .snapshotAntes(det.getSnapshotAntes())
                    .snapshotDepois(det.getSnapshotDepois())
                    .ipOrigem(det.getIpOrigem())
                    .userAgent(det.getUserAgent())
                    .build();
        }

        return AuditoriaDTO.builder()
                .id(l.getIdLogAuditoria())
                .registeredAt(l.getRegistradoEm() != null ? l.getRegistradoEm().toString() : "")
                .actor(l.getAtorIdentificador())
                .area(areaNome)
                .action(l.getAcao())
                .operation(l.getTipoOperacao() != null ? l.getTipoOperacao() : "SYSTEM")
                .entity(l.getEntidade() != null ? l.getEntidade() : "")
                .affectedId(l.getIdRegistroAfetado() != null ? l.getIdRegistroAfetado() : "")
                .previousValues(SecretSanitizer.sanitize(l.getValoresAnteriores()))
                .newValues(SecretSanitizer.sanitize(l.getValoresPosteriores()))
                .details(SecretSanitizer.sanitize(l.getDetalhes()))
                .tipoAtor(l.getTipoAtor())
                .origem(l.getOrigem())
                .idDispositivo(l.getIdDispositivo())
                .detalheTecnico(detalheDTO)
                .build();
    }
}
