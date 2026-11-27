package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.model.dispositivo.Dispositivo;
import com.joaoribeiro.soldmecapplication.domain.repository.DispositivoRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.TarefaRepository;
import com.joaoribeiro.soldmecapplication.web.dto.dispositivo.DispositivoDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class DispositivoService {

    private final DispositivoRepository dispositivoRepository;
    private final TarefaRepository tarefaRepository;
    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    public static final String CODIGO_ESP32_UNICO = "ESP32-PLANIT-01";

    @Transactional
    public Dispositivo obterOuCriarDispositivoUnico() {
        return dispositivoRepository.findByCodigoDispositivo(CODIGO_ESP32_UNICO)
                .orElseGet(() -> {
                    Dispositivo d = Dispositivo.builder()
                            .idEmpresa(1)
                            .codigoDispositivo(CODIGO_ESP32_UNICO)
                            .nomeDispositivo("ESP32 PlanIT (Físico USB)")
                            .estadoConexao("offline")
                            .nivelBateria(100)
                            .versaoFirmware("1.0.0-USB")
                            .dataCadastro(LocalDateTime.now())
                            .build();
                    return dispositivoRepository.save(d);
                });
    }

    @Transactional(readOnly = true)
    public List<DispositivoDTO> listarDispositivos() {
        Dispositivo d = obterOuCriarDispositivoUnico();
        return Collections.singletonList(toDTO(d));
    }

    @Transactional(readOnly = true)
    public DispositivoDTO obterDispositivoUnicoDTO() {
        Dispositivo d = obterOuCriarDispositivoUnico();
        return toDTO(d);
    }

    @Transactional
    public void registrarConexao(String portaSerial) {
        obterOuCriarDispositivoUnico();
        jdbcTemplate.update("EXEC dbo.sp_RegistrarConexaoESP32 ?, ?, 'online'", CODIGO_ESP32_UNICO, portaSerial);
        log.info("ESP32 físico conectado na porta serial: {}", portaSerial);
    }

    @Transactional
    public void registrarDesconexao() {
        obterOuCriarDispositivoUnico();
        jdbcTemplate.update("EXEC dbo.sp_RegistrarConexaoESP32 ?, NULL, 'offline'", CODIGO_ESP32_UNICO);
        log.info("ESP32 físico desconectado da USB.");
    }

    @Transactional
    public void atualizarComunicacao() {
        jdbcTemplate.update("EXEC dbo.sp_AtualizarHeartbeatESP32 ?", CODIGO_ESP32_UNICO);
    }

    public DispositivoDTO toDTO(Dispositivo d) {
        long pending = 0;
        long processed = 0;
        try {
            java.util.Map<String, Object> metricas = jdbcTemplate.queryForMap("EXEC dbo.sp_ObterMetricasDispositivo");
            if (metricas != null) {
                pending = ((Number) metricas.getOrDefault("tarefasPendentes", 0)).longValue();
                processed = ((Number) metricas.getOrDefault("tarefasProcessadas", 0)).longValue();
            }
        } catch (Exception e) {
            pending = tarefaRepository.countPendingTasks();
            processed = tarefaRepository.countProcessedTasks();
        }

        return DispositivoDTO.builder()
                .idDispositivo(d.getIdDispositivo())
                .code(d.getCodigoDispositivo())
                .name(d.getNomeDispositivo() != null ? d.getNomeDispositivo() : "ESP32 PlanIT (Físico USB)")
                .status(d.getEstadoConexao() != null ? d.getEstadoConexao().toLowerCase() : "offline")
                .serialPort(d.getPortaSerial())
                .lastConnected(d.getUltimaConexao() != null ? d.getUltimaConexao().toString() : null)
                .lastDisconnected(d.getUltimaDesconexao() != null ? d.getUltimaDesconexao().toString() : null)
                .lastCommunication(d.getUltimaSincronizacao() != null ? d.getUltimaSincronizacao().toString() : null)
                .pendingTasksCount(pending)
                .processedTasksCount(processed)
                .battery(d.getNivelBateria() != null ? d.getNivelBateria() : 100)
                .firmwareVersion(d.getVersaoFirmware() != null ? d.getVersaoFirmware() : "1.0.0-USB")
                .build();
    }
}
