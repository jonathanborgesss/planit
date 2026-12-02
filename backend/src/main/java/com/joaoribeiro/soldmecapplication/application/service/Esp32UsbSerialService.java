package com.joaoribeiro.soldmecapplication.application.service;

import com.fazecast.jSerialComm.SerialPort;
import com.fazecast.jSerialComm.SerialPortDataListener;
import com.fazecast.jSerialComm.SerialPortEvent;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.joaoribeiro.soldmecapplication.domain.model.tarefa.Tarefa;
import com.joaoribeiro.soldmecapplication.domain.model.tarefa.TarefaMaterial;
import com.joaoribeiro.soldmecapplication.domain.repository.MaterialRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.TarefaMaterialRepository;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Service
@EnableScheduling
@RequiredArgsConstructor
public class Esp32UsbSerialService {

    private final TarefaService tarefaService;
    private final com.joaoribeiro.soldmecapplication.domain.repository.TarefaRepository tarefaRepository;
    private final DispositivoService dispositivoService;
    private final AuditoriaService auditoriaService;
    private final TarefaMaterialRepository tarefaMaterialRepository;
    private final MaterialRepository materialRepository;
    private final com.joaoribeiro.soldmecapplication.domain.repository.HistoricoTarefaRepository historicoTarefaRepository;
    private final com.joaoribeiro.soldmecapplication.domain.repository.FuncionarioRepository funcionarioRepository;
    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private SerialPort activePort = null;
    private final Object portLock = new Object();
    private final AtomicBoolean isConnecting = new AtomicBoolean(false);
    private final StringBuilder incomingBuffer = new StringBuilder();

    // Cache de ACKs e controle de reenvio
    private final Map<Integer, Long> sentTimestamps = new ConcurrentHashMap<>();
    private static final long ACK_TIMEOUT_MS = 10000; // 10 segundos
    private static final int MAX_RETRIES = 5;

    public static final int ID_PLANIT_DISPOSITIVO = 123456789;
    public static final int BAUD_RATE = 115200;

    @PostConstruct
    public void init() {
        log.info("Iniciando serviço de comunicação USB Serial com ESP32...");
        tentarConexaoSerial();
    }

    @PreDestroy
    public void cleanup() {
        fecharPortaSerial();
    }

    private int cicloContador = 0;

    /**
     * Ciclo periódico (a cada 3 segundos) para monitorar conexão e fila de tarefas pendentes.
     * Funciona de maneira autônoma e independente de qualquer navegador.
     */
    @Scheduled(fixedDelay = 3000)
    public void cicloMonitoramentoSerial() {
        synchronized (portLock) {
            if (activePort == null || !activePort.isOpen()) {
                tentarConexaoSerial();
            } else {
                // Verificar se a porta ainda é válida fisicamente
                if (!isPortaAindaValida(activePort)) {
                    log.warn("Porta serial {} desconectada fisicamente.", activePort.getSystemPortName());
                    fecharPortaSerial();
                    return;
                }

                // Heartbeat periódico a cada 6 segundos para manter a conexão USB confirmada no ESP32
                cicloContador++;
                if (cicloContador >= 2) {
                    cicloContador = 0;
                    enviarSincronizacaoTempo();
                }

                // Se conectado, processar envio de tarefas pendentes
                processarFilaTarefasPendentes();
            }
        }
    }

    /**
     * Tenta auto-detectar e conectar à porta serial correspondente ao ESP32.
     */
    public void tentarConexaoSerial() {
        if (!isConnecting.compareAndSet(false, true)) {
            return;
        }

        try {
            SerialPort[] ports = SerialPort.getCommPorts();
            if (ports == null || ports.length == 0) {
                // Nenhum dispositivo conectado
                dispositivoService.registrarDesconexao();
                return;
            }

            SerialPort candidate = null;

            // 1. Procurar por descrições típicas de adaptadores USB-Serial de ESP32 (CP210x, CH340, FTDI, USB Serial)
            for (SerialPort p : ports) {
                String desc = (p.getPortDescription() + " " + p.getDescriptivePortName()).toLowerCase();
                if (desc.contains("cp210") || desc.contains("ch340") || desc.contains("ch341") ||
                    desc.contains("usb-serial") || desc.contains("usb serial") || desc.contains("uart") ||
                    desc.contains("silicon labs") || desc.contains("wch") || desc.contains("esp32")) {
                    candidate = p;
                    break;
                }
            }

            // 2. Se houver apenas uma porta serial disponível no sistema, usar como candidata
            if (candidate == null && ports.length == 1) {
                candidate = ports[0];
            }

            if (candidate == null) {
                dispositivoService.registrarDesconexao();
                return;
            }

            log.info("Porta serial candidata encontrada: {} ({})", candidate.getSystemPortName(), candidate.getDescriptivePortName());

            synchronized (portLock) {
                if (activePort != null && activePort.isOpen()) {
                    if (activePort.getSystemPortName().equalsIgnoreCase(candidate.getSystemPortName())) {
                        return; // Já conectada
                    }
                    fecharPortaSerial();
                }

                candidate.setBaudRate(BAUD_RATE);
                candidate.setNumDataBits(8);
                candidate.setNumStopBits(SerialPort.ONE_STOP_BIT);
                candidate.setParity(SerialPort.NO_PARITY);
                candidate.setComPortTimeouts(SerialPort.TIMEOUT_READ_SEMI_BLOCKING, 200, 200);

                if (candidate.openPort()) {
                    activePort = candidate;
                    configurarListenerSerial(activePort);
                    sentTimestamps.clear();
                    tarefaService.resetarTentativasEnvioParaReconexao();

                    dispositivoService.registrarConexao(activePort.getSystemPortName());
                    auditoriaService.registrarLog(
                            "SISTEMA",
                            4, // Dispositivos
                            "ESP32 Conectado na porta " + activePort.getSystemPortName(),
                            "USB_CONNECT",
                            "Dispositivo",
                            "ESP32-PLANIT-01",
                            "Conexão serial estabelecida com sucesso a " + BAUD_RATE + " baud."
                    );

                    // Aguardar inicialização do ESP32 após toggle de DTR/RTS
                    try { Thread.sleep(1800); } catch (InterruptedException ignored) {}

                    // Sincronizar relógio com o ESP32 (tipo 0)
                    enviarSincronizacaoTempo();

                    // Sincronizar compromissos do dia para o menu Notificações do ESP32
                    sincronizarCompromissosDoDia();

                    // Processar pendências imediatamente
                    processarFilaTarefasPendentes();
                } else {
                    log.warn("Falha ao abrir porta serial: {}", candidate.getSystemPortName());
                    dispositivoService.registrarDesconexao();
                }
            }
        } catch (Exception e) {
            log.error("Erro durante conexão serial com ESP32: {}", e.getMessage(), e);
        } finally {
            isConnecting.set(false);
        }
    }

    private void configurarListenerSerial(SerialPort port) {
        port.addDataListener(new SerialPortDataListener() {
            @Override
            public int getListeningEvents() {
                return SerialPort.LISTENING_EVENT_DATA_AVAILABLE;
            }

            @Override
            public void serialEvent(SerialPortEvent event) {
                if (event.getEventType() != SerialPort.LISTENING_EVENT_DATA_AVAILABLE) return;

                byte[] newData = new byte[port.bytesAvailable()];
                int numRead = port.readBytes(newData, newData.length);
                if (numRead > 0) {
                    String str = new String(newData, 0, numRead, StandardCharsets.UTF_8);
                    processarTextoRecebido(str);
                }
            }
        });
    }

    private void processarTextoRecebido(String chunk) {
        synchronized (incomingBuffer) {
            incomingBuffer.append(chunk);

            int newlineIndex;
            while ((newlineIndex = incomingBuffer.indexOf("\n")) != -1) {
                String line = incomingBuffer.substring(0, newlineIndex).trim();
                incomingBuffer.delete(0, newlineIndex + 1);

                if (!line.isEmpty()) {
                    processarLinhaSerial(line);
                }
            }
        }
    }

    // Encapsula dados do operador vinculado
    public record OperadorDispositivo(String nomeAtor, Integer idFuncionario, Integer idDispositivo, String codigoDispositivo) {}

    // Resolve o funcionario e dados do dispositivo vinculado para auditoria
    public OperadorDispositivo resolverOperadorDispositivo() {
        try {
            var disp = dispositivoService.obterOuCriarDispositivoUnico();
            Integer idDisp = disp.getIdDispositivo();
            String codDisp = disp.getCodigoDispositivo() != null ? disp.getCodigoDispositivo() : "ESP32-PLANIT-01";
            Integer idFunc = disp.getIdFuncionarioVinculado();
            if (idFunc != null) {
                var optF = funcionarioRepository.findById(idFunc);
                if (optF.isPresent()) {
                    var f = optF.get();
                    String ator = f.getNome() + " (" + f.getCodigoMatricula() + ")";
                    return new OperadorDispositivo(ator, f.getIdFuncionario(), idDisp, codDisp);
                }
            }
            return new OperadorDispositivo(codDisp, null, idDisp, codDisp);
        } catch (Exception e) {
            log.warn("Erro ao resolver operador do dispositivo: {}", e.getMessage());
            return new OperadorDispositivo("ESP32-PLANIT-01", null, null, "ESP32-PLANIT-01");
        }
    }

    // Processa cada linha de texto recebida via porta serial
    private void processarLinhaSerial(String line) {
        log.info("[ESP32 SERIAL RX]: {}", line);
        dispositivoService.atualizarComunicacao();

        OperadorDispositivo op = resolverOperadorDispositivo();
        try {
            // Define contexto no banco
            jdbcTemplate.update("EXEC sp_set_session_context 'UserName', ?", op.nomeAtor());
        } catch (Exception ignored) {
            // Ignora falha de sessao
        }

        // Verificar se é JSON
        if (line.startsWith("{") && line.endsWith("}")) {
            try {
                JsonNode json = objectMapper.readTree(line);
                int tipo = json.has("tipo") ? json.get("tipo").asInt() : -1;
                int idTarefa = json.has("idTarefa") ? json.get("idTarefa").asInt() : 0;

                switch (tipo) {
                    case 0:
                        log.info("ESP32 confirmou sincronização de tempo.");
                        break;

                    case 2: // Confirmar Recebimento (ACK)
                        log.info("ACK recebido do ESP32 para tarefa id={}", idTarefa);
                        tarefaRepository.findById(idTarefa).ifPresent(tarefaExistente -> {
                            if (tarefaExistente.getIdStatus() == TarefaService.STATUS_PENDING ||
                                tarefaExistente.getIdStatus() == TarefaService.STATUS_SENDING ||
                                tarefaExistente.getIdStatus() == TarefaService.STATUS_SENT) {
                                tarefaService.atualizarStatus(idTarefa, TarefaService.STATUS_RECEIVED, op.nomeAtor(), "Recebimento confirmado pelo dispositivo ESP32.");
                            }
                        });
                        sentTimestamps.put(idTarefa, Long.MAX_VALUE / 2);
                        auditoriaService.registrarLogComOrigem(
                                op.nomeAtor(),
                                1, // Tarefas
                                "Confirmação de recebimento da tarefa ID: " + idTarefa,
                                "TASK_ACK",
                                "Tarefa",
                                String.valueOf(idTarefa),
                                "Dispositivo confirmou o recebimento da tarefa (Tipo 2).",
                                "Dispositivo",
                                "ESP32",
                                op.idFuncionario(),
                                op.idDispositivo()
                        );
                        break;

                    case 3: // Confirmar Início
                        log.info("ESP32 iniciou execução da tarefa id={}", idTarefa);
                        var optTarefa = tarefaRepository.findById(idTarefa);
                        if (optTarefa.isPresent() && optTarefa.get().getIdStatus() == TarefaService.STATUS_DEFERRED) {
                            log.warn("Tentativa de iniciar tarefa adiada ID={} bloqueada pelo dispositivo.", idTarefa);
                            auditoriaService.registrarLogComOrigem(
                                    op.nomeAtor(),
                                    1,
                                    "Tentativa de iniciar tarefa adiada rejeitada: ID " + idTarefa,
                                    "TASK_START_REJECTED",
                                    "Tarefa",
                                    String.valueOf(idTarefa),
                                    "Dispositivo tentou iniciar tarefa em estado adiado. Ação bloqueada pelas regras de negócio.",
                                    "Dispositivo",
                                    "ESP32",
                                    op.idFuncionario(),
                                    op.idDispositivo()
                            );
                            break;
                        }
                        tarefaService.atualizarStatus(idTarefa, TarefaService.STATUS_IN_PROGRESS, op.nomeAtor(), "Execução iniciada pelo operador no ESP32.");
                        auditoriaService.registrarLogComOrigem(
                                op.nomeAtor(),
                                1,
                                "Início de execução da tarefa ID: " + idTarefa,
                                "TASK_START",
                                "Tarefa",
                                String.valueOf(idTarefa),
                                "Operador acionou o início da tarefa no menu do dispositivo (Tipo 3).",
                                "Dispositivo",
                                "ESP32",
                                op.idFuncionario(),
                                op.idDispositivo()
                        );
                        break;

                    case 4: // Confirmar Pausa
                        log.info("ESP32 pausou a tarefa id={}", idTarefa);
                        tarefaService.pausarTarefa(idTarefa, 6, "Pausa acionada pelo operador no ESP32", "ESP32", op.idDispositivo());
                        break;

                    case 5: // Confirmar Adiamento (+10 minutos a cada clique)
                        log.info("ESP32 solicitou adiamento da tarefa id={} em 10 minutos", idTarefa);
                        tarefaService.adiarTarefa10Minutos(idTarefa, op.nomeAtor());
                        auditoriaService.registrarLogComOrigem(
                                op.nomeAtor(),
                                1,
                                "Adiamento de 10 min da tarefa ID: " + idTarefa,
                                "TASK_DEFER",
                                "Tarefa",
                                String.valueOf(idTarefa),
                                "Operador acionou o adiamento no dispositivo ESP32 (+10 minutos).",
                                "Dispositivo",
                                "ESP32",
                                op.idFuncionario(),
                                op.idDispositivo()
                        );
                        break;

                    case 6: // Confirmar Conclusão
                        log.info("ESP32 concluiu a tarefa id={}", idTarefa);
                        tarefaService.atualizarStatus(idTarefa, TarefaService.STATUS_COMPLETED, op.nomeAtor(), "Tarefa concluída pelo operador no ESP32.");
                        auditoriaService.registrarLogComOrigem(
                                op.nomeAtor(),
                                1,
                                "Conclusão da tarefa ID: " + idTarefa,
                                "TASK_COMPLETE",
                                "Tarefa",
                                String.valueOf(idTarefa),
                                "Operador concluiu a tarefa no dispositivo (Tipo 6).",
                                "Dispositivo",
                                "ESP32",
                                op.idFuncionario(),
                                op.idDispositivo()
                        );
                        break;

                    default:
                        log.debug("Mensagem JSON com tipo não tratado: {}", tipo);
                        break;
                }
            } catch (Exception e) {
                log.debug("Linha não pôde ser interpretada como JSON: {}", e.getMessage());
            }
        } else if (line.contains("[App] Tarefa marcada como Concluída!")) {
            log.info("Log de conclusão recebido do ESP32 via texto.");
        }
    }

    /**
     * Envia a sincronização de tempo para o dispositivo (tipo 0).
     */
    public void enviarSincronizacaoTempo() {
        try {
            Map<String, Object> msg = new HashMap<>();
            msg.put("idPlanit", ID_PLANIT_DISPOSITIVO);
            msg.put("tipo", 0);
            msg.put("tempo", System.currentTimeMillis() / 1000);

            enviarJsonSerial(msg);
            log.info("Sincronização de tempo transmitida ao ESP32 via USB.");
        } catch (Exception e) {
            log.error("Erro ao enviar sincronização de tempo: {}", e.getMessage());
        }
    }

    /**
     * Sincroniza apenas as tarefas ATIVAS e NÃO CONCLUÍDAS programadas para hoje com o ESP32,
     * permitindo que o menu de Notificações liste todos os compromissos pendentes do dia,
     * sem poluir o dispositivo com tarefas já concluídas ou canceladas.
     */
    public void sincronizarCompromissosDoDia() {
        if (!isConectado()) return;
        try {
            List<Tarefa> hoje = tarefaService.obterCompromissosDoDia().stream()
                    .filter(t -> t.getIdStatus() != TarefaService.STATUS_COMPLETED && t.getIdStatus() != TarefaService.STATUS_CANCELLED)
                    .toList();
            log.info("Sincronizando {} compromissos ativos do dia com o ESP32...", hoje.size());
            for (Tarefa t : hoje) {
                enviarCompromissoAoEsp32(t);
            }
        } catch (Exception e) {
            log.error("Erro ao sincronizar compromissos do dia: {}", e.getMessage());
        }
    }

    private void enviarCompromissoAoEsp32(Tarefa t) {
        if (t.getIdStatus() == TarefaService.STATUS_COMPLETED || t.getIdStatus() == TarefaService.STATUS_CANCELLED) {
            return;
        }

        try {
            List<Map<String, Object>> materiaisList = new ArrayList<>();
            List<TarefaMaterial> tmMats = tarefaMaterialRepository.findByIdTarefa(t.getIdTarefa());
            for (TarefaMaterial tm : tmMats) {
                materialRepository.findById(tm.getIdMaterial()).ifPresent(m -> {
                    Map<String, Object> matItem = new HashMap<>();
                    matItem.put("material", m.getNome());
                    matItem.put("quantidade", tm.getQuantidadeNecessaria());
                    materiaisList.add(matItem);
                });
            }

            int statusEsp = 2; // Default Recebido
            if (t.getIdStatus() == TarefaService.STATUS_IN_PROGRESS) statusEsp = 3;
            else if (t.getIdStatus() == TarefaService.STATUS_PAUSED) statusEsp = 4;
            else if (t.getIdStatus() == TarefaService.STATUS_DEFERRED) statusEsp = 5;

            long adiados = 0;
            if (t.getIdStatus() == TarefaService.STATUS_DEFERRED) {
                adiados = historicoTarefaRepository.findByIdTarefaOrderByRegistradoEmAsc(t.getIdTarefa()).stream()
                        .filter(h -> h.getStatusNovo() != null && h.getStatusNovo() == TarefaService.STATUS_DEFERRED)
                        .count() * 10;
                if (adiados == 0) adiados = 10;
            }

            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("idPlanit", ID_PLANIT_DISPOSITIVO);
            payload.put("idTarefa", t.getIdTarefa());
            payload.put("tipo", 1); // 1 = Receber Tarefa
            payload.put("status", statusEsp);
            payload.put("titulo", t.getTitulo());
            payload.put("descricao", t.getDescricao() != null ? t.getDescricao() : "");
            payload.put("horaFim", t.getHoraFimPrevista() != null ? t.getHoraFimPrevista().toString().substring(0, 5) : "");
            payload.put("minutosAdiados", adiados);
            payload.put("materiais", materiaisList);

            enviarJsonSerial(payload);
            try { Thread.sleep(60); } catch (InterruptedException ignored) {}
        } catch (Exception e) {
            log.warn("Erro ao enviar compromisso do dia id={}: {}", t.getIdTarefa(), e.getMessage());
        }
    }

    /**
     * Processa tarefas pendentes armazenadas no banco de dados.
     * Banco de dados é a fonte da verdade: persistência total mesmo após reinicializações.
     */
    public void processarFilaTarefasPendentes() {
        if (!isConectado()) return;

        List<Tarefa> pendentes = tarefaService.obterTarefasPendentesParaTransmissao();
        if (pendentes.isEmpty()) return;

        long agora = System.currentTimeMillis();

        for (Tarefa t : pendentes) {
            // Se já foi enviada recentemente e aguarda ACK dentro do timeout, não reenviar ainda
            Long ultimoEnvio = sentTimestamps.get(t.getIdTarefa());
            if (ultimoEnvio != null && (agora - ultimoEnvio) < ACK_TIMEOUT_MS) {
                continue;
            }

            if (t.getTentativasEnvio() >= MAX_RETRIES) {
                log.warn("Tarefa id={} atingiu limite de tentativas ({})", t.getIdTarefa(), MAX_RETRIES);
                tarefaService.registrarFalhaEnvio(t.getIdTarefa(), "Limite de tentativas de envio USB excedido.");
                continue;
            }

            transmitirTarefaAoEsp32(t);
        }
    }

    private void transmitirTarefaAoEsp32(Tarefa t) {
        try {
            tarefaService.marcarComoEnviando(t.getIdTarefa());

            // Montar lista de materiais conforme ReceberTarefa.json
            List<Map<String, Object>> materiaisList = new ArrayList<>();
            List<TarefaMaterial> tmMats = tarefaMaterialRepository.findByIdTarefa(t.getIdTarefa());
            for (TarefaMaterial tm : tmMats) {
                materialRepository.findById(tm.getIdMaterial()).ifPresent(m -> {
                    Map<String, Object> matItem = new HashMap<>();
                    matItem.put("material", m.getNome());
                    matItem.put("quantidade", tm.getQuantidadeNecessaria());
                    materiaisList.add(matItem);
                });
            }

            int statusEsp = 2; // Default Recebido
            if (t.getIdStatus() == TarefaService.STATUS_IN_PROGRESS) statusEsp = 3;
            else if (t.getIdStatus() == TarefaService.STATUS_PAUSED) statusEsp = 4;
            else if (t.getIdStatus() == TarefaService.STATUS_DEFERRED) statusEsp = 5;

            long adiados = 0;
            if (t.getIdStatus() == TarefaService.STATUS_DEFERRED) {
                adiados = historicoTarefaRepository.findByIdTarefaOrderByRegistradoEmAsc(t.getIdTarefa()).stream()
                        .filter(h -> h.getStatusNovo() != null && h.getStatusNovo() == TarefaService.STATUS_DEFERRED)
                        .count() * 10;
                if (adiados == 0) adiados = 10;
            }

            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("idPlanit", ID_PLANIT_DISPOSITIVO);
            payload.put("idTarefa", t.getIdTarefa());
            payload.put("tipo", 1); // 1 = Receber Tarefa
            payload.put("status", statusEsp);
            payload.put("titulo", t.getTitulo());
            payload.put("descricao", t.getDescricao() != null ? t.getDescricao() : "");
            payload.put("horaFim", t.getHoraFimPrevista() != null ? t.getHoraFimPrevista().toString().substring(0, 5) : "");
            payload.put("minutosAdiados", adiados);
            payload.put("materiais", materiaisList);

            boolean enviado = enviarJsonSerial(payload);
            if (enviado) {
                tarefaService.marcarComoEnviada(t.getIdTarefa());
                sentTimestamps.put(t.getIdTarefa(), System.currentTimeMillis());

                OperadorDispositivo op = resolverOperadorDispositivo();
                auditoriaService.registrarLogComOrigem(
                        "SISTEMA",
                        1, // Tarefas
                        "Transmissão USB da tarefa ID: " + t.getIdTarefa(),
                        "TASK_SEND_USB",
                        "Tarefa",
                        String.valueOf(t.getIdTarefa()),
                        "Tarefa transmitida pela porta serial para o ESP32 (tentativa " + t.getTentativasEnvio() + ").",
                        "Sistema",
                        "Job",
                        null,
                        op.idDispositivo()
                );
                log.info("Tarefa id={} transmitida com sucesso para o ESP32 via USB.", t.getIdTarefa());
            } else {
                tarefaService.registrarFalhaEnvio(t.getIdTarefa(), "Erro ao escrever na porta serial.");
            }
        } catch (Exception e) {
            log.error("Erro ao transmitir tarefa id={} ao ESP32: {}", t.getIdTarefa(), e.getMessage(), e);
            tarefaService.registrarFalhaEnvio(t.getIdTarefa(), e.getMessage());
        }
    }

    private boolean enviarJsonSerial(Object data) {
        synchronized (portLock) {
            if (activePort == null || !activePort.isOpen()) {
                return false;
            }

            try {
                String jsonStr = objectMapper.writeValueAsString(data) + "\n";
                byte[] bytes = jsonStr.getBytes(StandardCharsets.UTF_8);
                int written = activePort.writeBytes(bytes, bytes.length);
                return written == bytes.length;
            } catch (Exception e) {
                log.error("Erro na escrita serial: {}", e.getMessage());
                return false;
            }
        }
    }

    public boolean isConectado() {
        synchronized (portLock) {
            return activePort != null && activePort.isOpen();
        }
    }

    public String getPortaAtual() {
        synchronized (portLock) {
            return (activePort != null && activePort.isOpen()) ? activePort.getSystemPortName() : null;
        }
    }

    private boolean isPortaAindaValida(SerialPort port) {
        if (port == null || !port.isOpen()) return false;
        SerialPort[] available = SerialPort.getCommPorts();
        for (SerialPort p : available) {
            if (p.getSystemPortName().equalsIgnoreCase(port.getSystemPortName())) {
                return true;
            }
        }
        return false;
    }

    private void fecharPortaSerial() {
        synchronized (portLock) {
            if (activePort != null) {
                try {
                    activePort.removeDataListener();
                    activePort.closePort();
                } catch (Exception ignored) {}
                activePort = null;
            }
            sentTimestamps.clear();
            dispositivoService.registrarDesconexao();
            OperadorDispositivo op = resolverOperadorDispositivo();
            auditoriaService.registrarLogComOrigem(
                    "SISTEMA",
                    4, // Dispositivos
                    "ESP32 Desconectado da USB",
                    "USB_DISCONNECT",
                    "Dispositivo",
                    op.codigoDispositivo(),
                    "A conexão física serial USB com o ESP32 foi encerrada.",
                    "Sistema",
                    "Job",
                    null,
                    op.idDispositivo()
            );
        }
    }
}
