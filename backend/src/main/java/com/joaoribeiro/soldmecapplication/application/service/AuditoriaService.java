package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.model.auditoria.LogAuditoria;
import com.joaoribeiro.soldmecapplication.domain.repository.LogAuditoriaRepository;
import com.joaoribeiro.soldmecapplication.web.dto.auditoria.AuditoriaDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuditoriaService {

    private final LogAuditoriaRepository logAuditoriaRepository;
    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    private static final String[] AREAS = {
            "Geral", "Tarefas", "Materiais", "Funcionários", "Dispositivos", "Acessos", "Perfil", "Sistema"
    };

    @Transactional(readOnly = true)
    public Page<AuditoriaDTO> listarLogs(
            String ator,
            String tipoOperacao,
            String entidade,
            LocalDateTime dataInicio,
            LocalDateTime dataFim,
            Pageable pageable
    ) {
        Page<LogAuditoria> page = logAuditoriaRepository.findWithFilters(
                (ator != null && !ator.isBlank()) ? ator.trim() : null,
                (tipoOperacao != null && !tipoOperacao.isBlank()) ? tipoOperacao.trim() : null,
                (entidade != null && !entidade.isBlank()) ? entidade.trim() : null,
                dataInicio,
                dataFim,
                pageable
        );

        return page.map(this::toDTO);
    }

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
        try {
            jdbcTemplate.update(
                    "EXEC dbo.sp_RegistrarLogAuditoria 1, ?, ?, ?, ?, ?, ?, ?",
                    (ator != null && !ator.isBlank()) ? ator : "SISTEMA",
                    idArea,
                    acao,
                    tipoOperacao,
                    entidade,
                    idRegistroAfetado,
                    detalhes
            );
        } catch (Exception e) {
            log.error("Erro ao registrar log de auditoria no backend: {}", e.getMessage(), e);
        }
    }

    private AuditoriaDTO toDTO(LogAuditoria l) {
        String areaNome = (l.getIdArea() >= 1 && l.getIdArea() < AREAS.length) ? AREAS[l.getIdArea()] : "Sistema";
        return AuditoriaDTO.builder()
                .id(l.getIdLogAuditoria())
                .registeredAt(l.getRegistradoEm() != null ? l.getRegistradoEm().toString() : "")
                .actor(l.getAtorIdentificador())
                .area(areaNome)
                .action(l.getAcao())
                .operation(l.getTipoOperacao() != null ? l.getTipoOperacao() : "SYSTEM")
                .entity(l.getEntidade() != null ? l.getEntidade() : "")
                .affectedId(l.getIdRegistroAfetado() != null ? l.getIdRegistroAfetado() : "")
                .previousValues(l.getValoresAnteriores())
                .newValues(l.getValoresPosteriores())
                .details(l.getDetalhes())
                .build();
    }
}
