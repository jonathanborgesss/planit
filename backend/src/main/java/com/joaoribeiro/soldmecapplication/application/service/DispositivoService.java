package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.model.dispositivo.Dispositivo;
import com.joaoribeiro.soldmecapplication.domain.model.dispositivo.VinculoDispositivo;
import com.joaoribeiro.soldmecapplication.domain.model.funcionario.Funcionario;
import com.joaoribeiro.soldmecapplication.domain.repository.DispositivoRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.FuncionarioRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.TarefaRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.VinculoDispositivoRepository;
import com.joaoribeiro.soldmecapplication.web.dto.dispositivo.DispositivoDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

/* Servico de gestao e comunicacao com dispositivo ESP32 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DispositivoService {

    private final DispositivoRepository dispositivoRepository;
    private final VinculoDispositivoRepository vinculoRepository;
    private final FuncionarioRepository funcionarioRepository;
    private final TarefaRepository tarefaRepository;
    private final AuditoriaService auditoriaService;
    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    public static final String CODIGO_ESP32_UNICO = "ESP32-PLANIT-01";

    // Obtem ou cria o dispositivo unico no banco de dados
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

    // Retorna a listagem com o dispositivo existente
    @Transactional(readOnly = true)
    public List<DispositivoDTO> listarDispositivos() {
        Dispositivo d = obterOuCriarDispositivoUnico();
        return Collections.singletonList(toDTO(d));
    }

    // Retorna o DTO do dispositivo unico
    @Transactional(readOnly = true)
    public DispositivoDTO obterDispositivoUnicoDTO() {
        Dispositivo d = obterOuCriarDispositivoUnico();
        return toDTO(d);
    }

    // Atualiza estado de conexao do dispositivo no banco
    @Transactional
    public void atualizarEstadoConexao(String estado, String portaSerial) {
        Dispositivo d = obterOuCriarDispositivoUnico();
        d.setEstadoConexao(estado);
        d.setPortaSerial(portaSerial);
        if ("online".equalsIgnoreCase(estado)) {
            d.setUltimaConexao(LocalDateTime.now());
        } else if ("offline".equalsIgnoreCase(estado)) {
            d.setUltimaDesconexao(LocalDateTime.now());
        }
        dispositivoRepository.save(d);
    }

    // Registra conexao ativa do dispositivo
    @Transactional
    public void registrarConexao(String portaSerial) {
        atualizarEstadoConexao("online", portaSerial);
    }

    // Registra desconexao do dispositivo
    @Transactional
    public void registrarDesconexao() {
        atualizarEstadoConexao("offline", null);
    }

    // Atualiza data e hora do heartbeat da comunicacao serial
    @Transactional
    public void atualizarComunicacao() {
        jdbcTemplate.update("EXEC dbo.sp_AtualizarHeartbeatESP32 ?", CODIGO_ESP32_UNICO);
    }

    // Vincula dispositivo ao funcionario respeitando limite de um vinculo ativo
    @Transactional
    public void vincularDispositivo(Integer idDispositivo, Integer idFuncionario, String autor) {
        Dispositivo d = dispositivoRepository.findById(idDispositivo)
                .orElseThrow(() -> new IllegalArgumentException("Dispositivo não encontrado"));

        // Encerrar vinculo anterior se houver
        vinculoRepository.findByIdDispositivoAndAtivoTrueAndDataFimIsNull(idDispositivo).ifPresent(v -> {
            v.setAtivo(false);
            v.setDataFim(LocalDateTime.now());
            vinculoRepository.save(v);
        });

        d.setIdFuncionarioVinculado(idFuncionario);
        dispositivoRepository.save(d);

        if (idFuncionario != null) {
            VinculoDispositivo novo = VinculoDispositivo.builder()
                    .idDispositivo(idDispositivo)
                    .idFuncionario(idFuncionario)
                    .dataInicio(LocalDateTime.now())
                    .ativo(true)
                    .build();
            vinculoRepository.save(novo);
        }

        auditoriaService.registrarLogComOrigem(
                autor != null ? autor : "GESTOR",
                4, // Area Dispositivos
                "Vincular Dispositivo",
                "UPDATE",
                "Dispositivo",
                String.valueOf(idDispositivo),
                "Vínculo de dispositivo atualizado para o funcionário " + idFuncionario,
                "Gestor",
                "Web",
                idFuncionario,
                idDispositivo
        );
    }

    // Converte entidade de dispositivo para DTO com dados do colaborador vinculado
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

        Integer idFunc = d.getIdFuncionarioVinculado();
        String employeeId = null;
        String employeeName = null;

        if (idFunc != null) {
            Optional<Funcionario> optF = funcionarioRepository.findById(idFunc);
            if (optF.isPresent()) {
                employeeId = optF.get().getCodigoMatricula();
                employeeName = optF.get().getNome();
            }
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
                .idFuncionarioVinculado(idFunc)
                .idFuncionario(idFunc)
                .employeeId(employeeId)
                .employeeName(employeeName)
                .build();
    }
}
