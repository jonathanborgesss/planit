package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import com.joaoribeiro.soldmecapplication.domain.model.dispositivo.Dispositivo;
import com.joaoribeiro.soldmecapplication.domain.model.funcionario.Funcionario;
import com.joaoribeiro.soldmecapplication.domain.model.material.Material;
import com.joaoribeiro.soldmecapplication.domain.model.tarefa.*;
import com.joaoribeiro.soldmecapplication.domain.repository.*;
import com.joaoribeiro.soldmecapplication.web.dto.tarefa.HistoricoTarefaDTO;
import com.joaoribeiro.soldmecapplication.web.dto.tarefa.TarefaDTO;
import com.joaoribeiro.soldmecapplication.web.dto.tarefa.TarefaMaterialDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class TarefaService {

    private final TarefaRepository tarefaRepository;
    private final TarefaMaterialRepository tarefaMaterialRepository;
    private final HistoricoTarefaRepository historicoTarefaRepository;
    private final FuncionarioRepository funcionarioRepository;
    private final MaterialRepository materialRepository;
    private final DispositivoService dispositivoService;
    private final AuditoriaService auditoriaService;
    private final MotivoPausaRepository motivoPausaRepository;
    private final TarefaPausaRepository tarefaPausaRepository;
    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    // Status codes:
    // 1=PENDING, 2=SENDING, 3=SENT, 4=RECEIVED, 5=IN_PROGRESS, 6=PAUSED, 7=DEFERRED, 8=COMPLETED, 9=FAILED, 10=CANCELLED
    public static final int STATUS_PENDING = 1;
    public static final int STATUS_SENDING = 2;
    public static final int STATUS_SENT = 3;
    public static final int STATUS_RECEIVED = 4;
    public static final int STATUS_IN_PROGRESS = 5;
    public static final int STATUS_PAUSED = 6;
    public static final int STATUS_DEFERRED = 7;
    public static final int STATUS_COMPLETED = 8;
    public static final int STATUS_FAILED = 9;
    public static final int STATUS_CANCELLED = 10;

    @Transactional(readOnly = true)
    public List<TarefaDTO> listarTodas() {
        return tarefaRepository.findAll().stream()
                .map(this::toDTO)
                .sorted((a, b) -> Integer.compare(b.getIdTarefa(), a.getIdTarefa()))
                .toList();
    }

    // Retorna a listagem de tarefas atribuidas a um funcionario especifico
    @Transactional(readOnly = true)
    public List<TarefaDTO> listarPorFuncionario(Integer idFuncionario) {
        return tarefaRepository.findByIdFuncionario(idFuncionario).stream()
                .map(this::toDTO)
                .sorted((a, b) -> Integer.compare(b.getIdTarefa(), a.getIdTarefa()))
                .toList();
    }

    @Transactional(readOnly = true)
    public TarefaDTO buscarPorIdOuCodigo(String idOuCodigo) {
        return toDTO(findEntity(idOuCodigo));
    }

    @Transactional
    public TarefaDTO cadastrar(TarefaDTO dto) {
        if (dto.getTitle() == null || dto.getTitle().isBlank()) {
            throw new SoldMecException("Título obrigatório", "INVALID_TITLE", HttpStatus.BAD_REQUEST, "Informe o título da tarefa.");
        }

        Funcionario f = resolverFuncionario(dto.getEmployeeId(), dto.getIdFuncionario());
        if (!Boolean.TRUE.equals(f.getAtivo())) {
            throw new SoldMecException("Funcionário inativo", "EMPLOYEE_INACTIVE", HttpStatus.BAD_REQUEST, "Selecione um funcionário ativo.");
        }

        LocalDate dataProg = (dto.getDate() != null && !dto.getDate().isBlank())
                ? LocalDate.parse(dto.getDate().trim())
                : LocalDate.now();

        LocalTime horaInicio = (dto.getTime() != null && !dto.getTime().isBlank())
                ? LocalTime.parse(dto.getTime().trim().length() == 5 ? dto.getTime().trim() + ":00" : dto.getTime().trim())
                : LocalTime.of(8, 0);

        if (dto.getEndTime() == null || dto.getEndTime().isBlank()) {
            throw new SoldMecException("Horário de término previsto obrigatório", "END_TIME_REQUIRED", HttpStatus.BAD_REQUEST, "Informe o horário de término previsto.");
        }

        LocalDate dataFim = (dto.getEndDate() != null && !dto.getEndDate().isBlank())
                ? LocalDate.parse(dto.getEndDate().trim())
                : dataProg;

        LocalTime horaFim = LocalTime.parse(dto.getEndTime().trim().length() == 5 ? dto.getEndTime().trim() + ":00" : dto.getEndTime().trim());

        LocalDateTime inicioProgramado = LocalDateTime.of(dataProg, horaInicio);
        LocalDateTime fimPrevisto = LocalDateTime.of(dataFim, horaFim);

        if (!fimPrevisto.isAfter(inicioProgramado)) {
            throw new SoldMecException("Fim previsto deve ser posterior ao início", "INVALID_SCHEDULE", HttpStatus.BAD_REQUEST, "O término previsto deve ser posterior ao início programado.");
        }

        int prioridadeId = resolverPrioridade(dto.getPriority());

        Dispositivo disp = dispositivoService.obterOuCriarDispositivoUnico();

        String codigo = dto.getId();
        if (codigo == null || codigo.isBlank()) {
            codigo = gerarProximoCodigo();
        } else if (tarefaRepository.findByCodigoTarefa(codigo.trim()).isPresent()) {
            codigo = gerarProximoCodigo();
        }

        Tarefa t = Tarefa.builder()
                .idEmpresa(1)
                .codigoTarefa(codigo)
                .titulo(dto.getTitle().trim())
                .descricao(dto.getDescription() != null ? dto.getDescription().trim() : "")
                .idFuncionario(f.getIdFuncionario())
                .idDispositivo(disp.getIdDispositivo())
                .idPrioridade(prioridadeId)
                .idStatus(STATUS_PENDING) // 1 = PENDING (armazenada e aguardando envio USB)
                .dataProgramada(dataProg)
                .horaInicioPrevista(horaInicio)
                .dataFimPrevista(dataFim)
                .horaFimPrevista(horaFim)
                .fimPrevisto(fimPrevisto)
                .localizacaoPosto(dto.getLocation() != null && !dto.getLocation().isBlank() ? dto.getLocation().trim() : "Bancada de Produção")
                .tempoDecorridoMs(0L)
                .dataCriacao(LocalDateTime.now())
                .tentativasEnvio(0)
                .build();

        t = tarefaRepository.save(t);

        // Salvar materiais associados
        vincularMateriais(t.getIdTarefa(), dto);

        // Registrar no histórico da tarefa
        historicoTarefaRepository.save(HistoricoTarefa.builder()
                .idTarefa(t.getIdTarefa())
                .origemAcao("SISTEMA")
                .statusAnterior(null)
                .statusNovo(STATUS_PENDING)
                .descricaoAcao("Tarefa cadastrada e colocada na fila de transmissão para o ESP32.")
                .registradoEm(LocalDateTime.now())
                .build());

        log.info("Tarefa cadastrada com sucesso: id={}, codigo={}, status=PENDING", t.getIdTarefa(), t.getCodigoTarefa());
        return toDTO(t);
    }

    @Transactional
    public TarefaDTO atualizar(String idOuCodigo, TarefaDTO dto) {
        Tarefa t = findEntity(idOuCodigo);

        if (dto.getTitle() != null && !dto.getTitle().isBlank()) {
            t.setTitulo(dto.getTitle().trim());
        }
        if (dto.getDescription() != null) {
            t.setDescricao(dto.getDescription().trim());
        }
        if (dto.getEmployeeId() != null || dto.getIdFuncionario() != null) {
            Funcionario f = resolverFuncionario(dto.getEmployeeId(), dto.getIdFuncionario());
            t.setIdFuncionario(f.getIdFuncionario());
        }
        if (dto.getDate() != null && !dto.getDate().isBlank()) {
            t.setDataProgramada(LocalDate.parse(dto.getDate().trim()));
        }
        if (dto.getTime() != null && !dto.getTime().isBlank()) {
            t.setHoraInicioPrevista(LocalTime.parse(dto.getTime().trim().length() == 5 ? dto.getTime().trim() + ":00" : dto.getTime().trim()));
        }
        if (dto.getEndDate() != null && !dto.getEndDate().isBlank()) {
            t.setDataFimPrevista(LocalDate.parse(dto.getEndDate().trim()));
        }
        if (dto.getEndTime() != null && !dto.getEndTime().isBlank()) {
            t.setHoraFimPrevista(LocalTime.parse(dto.getEndTime().trim().length() == 5 ? dto.getEndTime().trim() + ":00" : dto.getEndTime().trim()));
        }
        if (t.getDataFimPrevista() != null && t.getHoraFimPrevista() != null) {
            t.setFimPrevisto(LocalDateTime.of(t.getDataFimPrevista(), t.getHoraFimPrevista()));
            LocalDateTime inicio = LocalDateTime.of(t.getDataProgramada(), t.getHoraInicioPrevista());
            if (!t.getFimPrevisto().isAfter(inicio)) {
                throw new SoldMecException("Fim previsto deve ser posterior ao início", "INVALID_SCHEDULE", HttpStatus.BAD_REQUEST, "O término previsto deve ser posterior ao início programado.");
            }
        }
        if (dto.getPriority() != null) {
            t.setIdPrioridade(resolverPrioridade(dto.getPriority()));
        }
        if (dto.getLocation() != null) {
            t.setLocalizacaoPosto(dto.getLocation().trim());
        }

        if (dto.getStatus() != null || dto.getIdStatus() != null) {
            int novoStatus = dto.getIdStatus() != null ? dto.getIdStatus() : mapearTextoParaStatus(dto.getStatus());
            if (novoStatus != t.getIdStatus()) {
                if (t.getIdStatus() == STATUS_DEFERRED && novoStatus == STATUS_IN_PROGRESS) {
                    throw new SoldMecException("Tarefa adiada não pode ser iniciada", "CANNOT_START_DEFERRED_TASK", HttpStatus.BAD_REQUEST, "Tarefas adiadas precisam ser reagendadas antes de iniciar.");
                }
                if (novoStatus == STATUS_PAUSED) {
                    pausarTarefa(t.getIdTarefa(), dto.getIdMotivoPausa(), dto.getMotivoPausa(), "WEB", null);
                } else if (t.getIdStatus() == STATUS_PAUSED && novoStatus == STATUS_IN_PROGRESS) {
                    retomarTarefa(t.getIdTarefa(), "WEB");
                } else {
                    atualizarStatus(t.getIdTarefa(), novoStatus, "FRONTEND", "Status da tarefa atualizado via painel: " + dto.getStatus());
                }
            }
        }

        t = tarefaRepository.save(t);

        if (dto.getMaterialIds() != null || dto.getMateriais() != null) {
            tarefaMaterialRepository.deleteByIdTarefa(t.getIdTarefa());
            vincularMateriais(t.getIdTarefa(), dto);
        }

        return toDTO(t);
    }

    @Transactional
    public void cancelarOuExcluir(String idOuCodigo) {
        Tarefa t = findEntity(idOuCodigo);

        if (t.getIdStatus() == STATUS_COMPLETED) {
            throw new SoldMecException("Tarefa já concluída", "TASK_ALREADY_COMPLETED", HttpStatus.BAD_REQUEST, "Tarefas concluídas não podem ser canceladas.");
        }

        int statusAnterior = t.getIdStatus();
        t.setIdStatus(STATUS_CANCELLED);
        tarefaRepository.save(t);

        historicoTarefaRepository.save(HistoricoTarefa.builder()
                .idTarefa(t.getIdTarefa())
                .origemAcao("USUARIO")
                .statusAnterior(statusAnterior)
                .statusNovo(STATUS_CANCELLED)
                .descricaoAcao("Tarefa cancelada pelo usuário.")
                .registradoEm(LocalDateTime.now())
                .build());
    }

    @Transactional
    public void adiarTarefa10Minutos(Integer idTarefa, String origem) {
        Tarefa t = tarefaRepository.findById(idTarefa).orElse(null);
        if (t == null) {
            log.warn("Tarefa não encontrada para adiamento: id={}", idTarefa);
            return;
        }

        LocalTime inicio = t.getHoraInicioPrevista();
        if (inicio == null) {
            inicio = LocalTime.now();
        }
        LocalTime novoInicio = inicio.plusMinutes(10);
        t.setHoraInicioPrevista(novoInicio);

        if (t.getHoraFimPrevista() != null) {
            t.setHoraFimPrevista(t.getHoraFimPrevista().plusMinutes(10));
        }

        int statusAntigo = t.getIdStatus();
        t.setIdStatus(STATUS_DEFERRED);
        String ator = (origem != null && !origem.isBlank()) ? origem : "ESP32 (ESP32-PLANIT-01)";
        try {
            jdbcTemplate.update("EXEC sp_set_session_context 'UserName', ?", ator);
        } catch (Exception ignored) {}
        t = tarefaRepository.save(t);

        historicoTarefaRepository.save(HistoricoTarefa.builder()
                .idTarefa(t.getIdTarefa())
                .origemAcao(origem)
                .statusAnterior(statusAntigo)
                .statusNovo(STATUS_DEFERRED)
                .descricaoAcao("Tarefa adiada em 10 minutos. Novo início: " + novoInicio)
                .registradoEm(LocalDateTime.now())
                .build());

        auditoriaService.registrarLog(
                origem,
                1, // Tarefas
                "Adiamento da tarefa ID: " + idTarefa,
                "TASK_DEFER",
                "Tarefa",
                String.valueOf(idTarefa),
                "Tarefa adiada em 10 minutos (+10m). Novo início previsto: " + novoInicio
        );
    }

    @Transactional(readOnly = true)
    public List<Tarefa> obterCompromissosDoDia() {
        return tarefaRepository.findByDataProgramada(LocalDate.now());
    }

    @Transactional
    public void atualizarStatus(Integer idTarefa, int novoStatus, String origem, String descricao) {
        Tarefa tCheck = tarefaRepository.findById(idTarefa).orElse(null);
        if (tCheck != null && tCheck.getIdStatus() == STATUS_DEFERRED && novoStatus == STATUS_IN_PROGRESS) {
            throw new SoldMecException("Tarefa adiada não pode ser iniciada", "CANNOT_START_DEFERRED_TASK", HttpStatus.BAD_REQUEST, "Tarefas adiadas precisam ser reagendadas antes de iniciar.");
        }
        String ator = (origem != null && !origem.isBlank()) ? origem : "ESP32 (ESP32-PLANIT-01)";
        try {
            jdbcTemplate.update(
                    "EXEC dbo.sp_AtualizarStatusTarefa @idTarefa = ?, @novoStatus = ?, @origemAcao = ?, @descricaoAcao = ?",
                    idTarefa,
                    novoStatus,
                    ator,
                    descricao != null ? descricao : "Atualização de status via dispositivo físico USB."
            );
            log.info("Status da tarefa id={} alterado para {} por {} via sp_AtualizarStatusTarefa", idTarefa, novoStatus, ator);
        } catch (Exception e) {
            log.warn("Fallback para atualização JPA de status de tarefa: {}", e.getMessage());
            Tarefa t = tarefaRepository.findById(idTarefa).orElse(null);
            if (t == null) {
                log.warn("Tentativa de atualizar status de tarefa inexistente: id={}", idTarefa);
                return;
            }

            int statusAntigo = t.getIdStatus();
            if (statusAntigo == novoStatus) {
                return;
            }

            t.setIdStatus(novoStatus);

            LocalDateTime now = LocalDateTime.now();
            if (novoStatus == STATUS_RECEIVED) {
                t.setConfirmadoEm(now);
            } else if (novoStatus == STATUS_IN_PROGRESS && t.getIniciadoEm() == null) {
                t.setIniciadoEm(now);
            } else if (novoStatus == STATUS_COMPLETED) {
                t.setConcluidoEm(now);
            }

            try {
                jdbcTemplate.update("EXEC sp_set_session_context 'UserName', ?", ator);
            } catch (Exception ignored) {}

            tarefaRepository.save(t);

            historicoTarefaRepository.save(HistoricoTarefa.builder()
                    .idTarefa(t.getIdTarefa())
                    .origemAcao(ator)
                    .statusAnterior(statusAntigo)
                    .statusNovo(novoStatus)
                    .descricaoAcao(descricao != null ? descricao : "Atualização de status via dispositivo físico USB.")
                    .registradoEm(now)
                    .build());
        }
    }

    @Transactional(readOnly = true)
    public List<Tarefa> obterTarefasPendentesParaTransmissao() {
        return tarefaRepository.findPendingTasksForTransmission();
    }

    @Transactional
    public void marcarComoEnviando(Integer idTarefa) {
        tarefaRepository.findById(idTarefa).ifPresent(t -> {
            try {
                jdbcTemplate.update("EXEC sp_set_session_context 'UserName', 'SISTEMA'");
            } catch (Exception ignored) {}
            if (t.getIdStatus() == STATUS_PENDING) {
                t.setIdStatus(STATUS_SENDING);
            }
            t.setTentativasEnvio(t.getTentativasEnvio() + 1);
            t.setUltimoEnvio(LocalDateTime.now());
            tarefaRepository.save(t);
        });
    }

    @Transactional
    public void marcarComoEnviada(Integer idTarefa) {
        tarefaRepository.findById(idTarefa).ifPresent(t -> {
            try {
                jdbcTemplate.update("EXEC sp_set_session_context 'UserName', 'SISTEMA'");
            } catch (Exception ignored) {}
            if (t.getIdStatus() == STATUS_SENDING) {
                t.setIdStatus(STATUS_SENT);
            }
            t.setUltimoEnvio(LocalDateTime.now());
            tarefaRepository.save(t);
        });
    }

    @Transactional
    public void registrarFalhaEnvio(Integer idTarefa, String erro) {
        tarefaRepository.findById(idTarefa).ifPresent(t -> {
            t.setMensagemErro(erro);
            // Volta para PENDING para retentar quando o ESP32 for reconectado
            t.setIdStatus(STATUS_PENDING);
            tarefaRepository.save(t);
        });
    }

    @Transactional
    public void resetarTentativasEnvioParaReconexao() {
        List<Tarefa> pendentes = tarefaRepository.findPendingTasksForTransmission();
        for (Tarefa t : pendentes) {
            t.setTentativasEnvio(0);
            t.setMensagemErro(null);
            tarefaRepository.save(t);
        }
    }

    private void vincularMateriais(Integer idTarefa, TarefaDTO dto) {
        if (dto.getMateriais() != null && !dto.getMateriais().isEmpty()) {
            for (TarefaMaterialDTO matDto : dto.getMateriais()) {
                Material m = null;
                if (matDto.getIdMaterial() != null) {
                    m = materialRepository.findById(matDto.getIdMaterial()).orElse(null);
                } else if (matDto.getMaterial() != null) {
                    m = materialRepository.findByCodigoMaterial(matDto.getMaterial())
                            .orElseGet(() -> materialRepository.findAll().stream()
                                    .filter(mat -> mat.getNome().equalsIgnoreCase(matDto.getMaterial().trim()))
                                    .findFirst().orElse(null));
                }
                if (m != null) {
                    tarefaMaterialRepository.save(TarefaMaterial.builder()
                            .idTarefa(idTarefa)
                            .idMaterial(m.getIdMaterial())
                            .quantidadeNecessaria(matDto.getQuantidade() != null && matDto.getQuantidade() > 0 ? matDto.getQuantidade() : 1)
                            .build());
                }
            }
        } else if (dto.getMaterialIds() != null && !dto.getMaterialIds().isEmpty()) {
            for (String matId : dto.getMaterialIds()) {
                materialRepository.findByCodigoMaterial(matId.trim()).ifPresent(m -> {
                    tarefaMaterialRepository.save(TarefaMaterial.builder()
                            .idTarefa(idTarefa)
                            .idMaterial(m.getIdMaterial())
                            .quantidadeNecessaria(1)
                            .build());
                });
            }
        }
    }

    private Funcionario resolverFuncionario(String employeeId, Integer idFuncionario) {
        if (idFuncionario != null) {
            return funcionarioRepository.findById(idFuncionario)
                    .orElseThrow(() -> new SoldMecException("Funcionário não encontrado", "EMPLOYEE_NOT_FOUND", HttpStatus.BAD_REQUEST, "Funcionário não encontrado"));
        }
        if (employeeId != null && !employeeId.isBlank()) {
            Optional<Funcionario> opt = funcionarioRepository.findByCodigoMatricula(employeeId.trim());
            if (opt.isPresent()) return opt.get();

            try {
                int num = Integer.parseInt(employeeId.trim().replace("FUN-", "").replace("fun-", ""));
                return funcionarioRepository.findById(num)
                        .orElseThrow(() -> new SoldMecException("Funcionário não encontrado", "EMPLOYEE_NOT_FOUND", HttpStatus.BAD_REQUEST, "Funcionário não encontrado"));
            } catch (NumberFormatException ignored) {}
        }

        List<Funcionario> all = funcionarioRepository.findByAtivoTrue();
        if (!all.isEmpty()) return all.get(0);

        throw new SoldMecException("Nenhum funcionário cadastrado", "NO_EMPLOYEES", HttpStatus.BAD_REQUEST, "Cadastre um funcionário antes de criar tarefas.");
    }

    private int resolverPrioridade(String p) {
        if (p == null) return 2; // Normal
        return switch (p.toLowerCase().trim()) {
            case "high", "alta" -> 3;
            case "low", "baixa" -> 1;
            default -> 2;
        };
    }

    private String mapearPrioridadeTexto(int p) {
        return switch (p) {
            case 3 -> "high";
            case 1 -> "low";
            default -> "normal";
        };
    }

    public static String mapearStatusTexto(int s) {
        return switch (s) {
            case STATUS_PENDING -> "pending";
            case STATUS_SENDING -> "sending";
            case STATUS_SENT -> "sent";
            case STATUS_RECEIVED -> "received";
            case STATUS_IN_PROGRESS -> "doing";
            case STATUS_PAUSED -> "paused";
            case STATUS_DEFERRED -> "deferred";
            case STATUS_COMPLETED -> "done";
            case STATUS_FAILED -> "failed";
            case STATUS_CANCELLED -> "cancelled";
            default -> "pending";
        };
    }

    public static int mapearTextoParaStatus(String s) {
        if (s == null) return STATUS_PENDING;
        return switch (s.toLowerCase().trim()) {
            case "pending", "pendente" -> STATUS_PENDING;
            case "sending", "enviando" -> STATUS_SENDING;
            case "sent", "enviada" -> STATUS_SENT;
            case "received", "recebida", "accepted", "aceita" -> STATUS_RECEIVED;
            case "doing", "em andamento", "in_progress" -> STATUS_IN_PROGRESS;
            case "paused", "pausada" -> STATUS_PAUSED;
            case "deferred", "postergada", "adiada" -> STATUS_DEFERRED;
            case "done", "concluída", "completed" -> STATUS_COMPLETED;
            case "failed", "falha" -> STATUS_FAILED;
            case "cancelled", "cancelada" -> STATUS_CANCELLED;
            default -> STATUS_PENDING;
        };
    }

    private Tarefa findEntity(String idOuCodigo) {
        if (idOuCodigo == null || idOuCodigo.isBlank()) {
            throw new SoldMecException("Identificador inválido", "INVALID_ID", HttpStatus.BAD_REQUEST, "ID de tarefa não fornecido.");
        }

        Optional<Tarefa> opt = tarefaRepository.findByCodigoTarefa(idOuCodigo.trim());
        if (opt.isPresent()) return opt.get();

        try {
            int numericId = Integer.parseInt(idOuCodigo.trim().replace("TAR-", "").replace("tar-", ""));
            return tarefaRepository.findById(numericId)
                    .orElseThrow(() -> new SoldMecException("Tarefa não encontrada", "TASK_NOT_FOUND", HttpStatus.NOT_FOUND, "Tarefa não encontrada: " + idOuCodigo));
        } catch (NumberFormatException e) {
            throw new SoldMecException("Tarefa não encontrada", "TASK_NOT_FOUND", HttpStatus.NOT_FOUND, "Tarefa não encontrada: " + idOuCodigo);
        }
    }

    private String gerarProximoCodigo() {
        try {
            String cod = jdbcTemplate.queryForObject(
                    "DECLARE @cod NVARCHAR(30); EXEC dbo.sp_GerarProximoCodigo 'Tarefa', @cod OUTPUT; SELECT @cod;",
                    String.class
            );
            if (cod != null && !cod.isBlank()) return cod;
        } catch (Exception ignored) {}

        List<Tarefa> all = tarefaRepository.findAll();
        int max = 0;
        for (Tarefa t : all) {
            if (t.getCodigoTarefa() != null && t.getCodigoTarefa().startsWith("TAR-")) {
                try {
                    int num = Integer.parseInt(t.getCodigoTarefa().substring(4));
                    if (num > max) max = num;
                } catch (NumberFormatException ignored) {}
            }
        }
        return String.format("TAR-%03d", max + 1);
    }

    // Retorna todos os motivos de pausa cadastrados no sistema
    @Transactional(readOnly = true)
    public List<MotivoPausa> listarMotivosPausa() {
        return motivoPausaRepository.findByAtivoTrue();
    }

    // Registra pausa na tarefa associando motivo obrigatorio do catalogo
    @Transactional
    public void pausarTarefa(Integer idTarefa, Integer idMotivoPausa, String detalhes, String origem, Integer idDispositivo) {
        Tarefa t = findEntity(String.valueOf(idTarefa));

        if (idMotivoPausa == null) {
            if (origem != null && origem.toUpperCase().contains("ESP32")) {
                idMotivoPausa = 6; // Nao informado pelo dispositivo
            } else {
                throw new SoldMecException("Motivo da pausa é obrigatório", "PAUSE_REASON_REQUIRED", HttpStatus.BAD_REQUEST, "Selecione um motivo do catálogo para pausar a tarefa.");
            }
        }

        // Fechar qualquer pausa aberta
        tarefaPausaRepository.findByIdTarefaAndRetomadaEmIsNull(idTarefa).ifPresent(p -> {
            p.setRetomadaEm(LocalDateTime.now());
            tarefaPausaRepository.save(p);
        });

        TarefaPausa novaPausa = TarefaPausa.builder()
                .idTarefa(idTarefa)
                .idFuncionario(t.getIdFuncionario())
                .idMotivoPausa(idMotivoPausa)
                .detalhe(detalhes)
                .pausadaEm(LocalDateTime.now())
                .retomadaEm(null)
                .origem(origem != null ? origem : "WEB")
                .idDispositivo(idDispositivo)
                .build();
        tarefaPausaRepository.save(novaPausa);

        atualizarStatus(idTarefa, STATUS_PAUSED, origem != null ? origem : "WEB", "Pausa: " + (detalhes != null ? detalhes : ""));
    }

    // Registra a retomada de uma tarefa pausada
    @Transactional
    public void retomarTarefa(Integer idTarefa, String origem) {
        tarefaPausaRepository.findByIdTarefaAndRetomadaEmIsNull(idTarefa).ifPresent(p -> {
            p.setRetomadaEm(LocalDateTime.now());
            tarefaPausaRepository.save(p);
        });

        atualizarStatus(idTarefa, STATUS_IN_PROGRESS, origem != null ? origem : "WEB", "Tarefa retomada");
    }

    // Lista todas as pausas registradas para a tarefa
    @Transactional(readOnly = true)
    public List<TarefaPausa> listarPausasDaTarefa(Integer idTarefa) {
        return tarefaPausaRepository.findByIdTarefaOrderByPausadaEmDesc(idTarefa);
    }

    public TarefaDTO toDTO(Tarefa t) {
        Funcionario f = funcionarioRepository.findById(t.getIdFuncionario()).orElse(null);
        String employeeName = (f != null) ? f.getNome() : "Não atribuído";
        String employeeMatricula = (f != null) ? f.getCodigoMatricula() : "";

        List<TarefaMaterial> mats = tarefaMaterialRepository.findByIdTarefa(t.getIdTarefa());
        List<String> matCodes = new ArrayList<>();
        List<TarefaMaterialDTO> matDtos = new ArrayList<>();

        for (TarefaMaterial tm : mats) {
            materialRepository.findById(tm.getIdMaterial()).ifPresent(m -> {
                matCodes.add(m.getCodigoMaterial());
                matDtos.add(TarefaMaterialDTO.builder()
                        .idMaterial(m.getIdMaterial())
                        .material(m.getNome())
                        .quantidade(tm.getQuantidadeNecessaria())
                        .build());
            });
        }

        List<HistoricoTarefa> histDesc = historicoTarefaRepository.findByIdTarefaOrderByRegistradoEmDesc(t.getIdTarefa());
        List<HistoricoTarefaDTO> histDtos = histDesc.stream()
                .map(h -> HistoricoTarefaDTO.builder()
                        .text(h.getDescricaoAcao())
                        .at(h.getRegistradoEm().toString())
                        .origin(h.getOrigemAcao())
                        .build())
                .toList();

        // Calcular tempo decorrido (elapsedMs)
        long elapsedMs = 0L;
        if (t.getIniciadoEm() != null) {
            LocalDateTime fim = (t.getConcluidoEm() != null) ? t.getConcluidoEm() : LocalDateTime.now();
            elapsedMs = Math.max(0L, Duration.between(t.getIniciadoEm(), fim).toMillis());
        } else if (t.getTempoDecorridoMs() != null) {
            elapsedMs = t.getTempoDecorridoMs();
        }

        // Calcular tempo em pausa a partir da lista
        long pausedMs = 0L;
        List<HistoricoTarefa> histAsc = new ArrayList<>(histDesc);
        Collections.reverse(histAsc);
        LocalDateTime pauseStart = null;
        for (HistoricoTarefa h : histAsc) {
            if (h.getStatusNovo() != null && h.getStatusNovo() == STATUS_PAUSED) {
                pauseStart = h.getRegistradoEm();
            } else if (pauseStart != null) {
                pausedMs += Math.max(0L, Duration.between(pauseStart, h.getRegistradoEm()).toMillis());
                pauseStart = null;
            }
        }
        if (pauseStart != null) {
            LocalDateTime fimPausa = (t.getConcluidoEm() != null) ? t.getConcluidoEm() : LocalDateTime.now();
            pausedMs += Math.max(0L, Duration.between(pauseStart, fimPausa).toMillis());
        }

        // Buscar motivo de pausa ativa se houver
        var optAberta = tarefaPausaRepository.findByIdTarefaAndRetomadaEmIsNull(t.getIdTarefa());
        Integer idMotivo = optAberta.map(TarefaPausa::getIdMotivoPausa).orElse(null);
        String descMotivo = null;
        if (idMotivo != null) {
            descMotivo = motivoPausaRepository.findById(idMotivo).map(MotivoPausa::getDescricao).orElse(null);
        }

        // Calcular custo total decorrido da tarefa
        double taxaHora = (f != null && f.getPagamentoHora() != null) ? f.getPagamentoHora().doubleValue() : 0.0;
        double custoTotal = Math.round((elapsedMs / 3600000.0) * taxaHora * 100.0) / 100.0;

        return TarefaDTO.builder()
                .idTarefa(t.getIdTarefa())
                .id(t.getCodigoTarefa())
                .title(t.getTitulo())
                .description(t.getDescricao())
                .employeeId(employeeMatricula)
                .idFuncionario(t.getIdFuncionario())
                .employeeName(employeeName)
                .deviceId(t.getIdDispositivo())
                .date(t.getDataProgramada().toString())
                .time(t.getHoraInicioPrevista() != null ? t.getHoraInicioPrevista().toString().substring(0, 5) : "08:00")
                .endTime(t.getHoraFimPrevista() != null ? t.getHoraFimPrevista().toString().substring(0, 5) : "")
                .endDate(t.getDataFimPrevista() != null ? t.getDataFimPrevista().toString() : t.getDataProgramada().toString())
                .expectedEnd(t.getFimPrevisto() != null ? t.getFimPrevisto().toString() : "")
                .cost(custoTotal)
                .idMotivoPausa(idMotivo)
                .motivoPausa(descMotivo)
                .priority(mapearPrioridadeTexto(t.getIdPrioridade()))
                .status(mapearStatusTexto(t.getIdStatus()))
                .idStatus(t.getIdStatus())
                .location(t.getLocalizacaoPosto())
                .materialIds(matCodes)
                .materiais(matDtos)
                .elapsedMs(elapsedMs)
                .pausedMs(pausedMs)
                .startedAt(t.getIniciadoEm() != null ? t.getIniciadoEm().toString() : null)
                .completedAt(t.getConcluidoEm() != null ? t.getConcluidoEm().toString() : null)
                .history(histDtos)
                .tentativasEnvio(t.getTentativasEnvio())
                .confirmadoEm(t.getConfirmadoEm() != null ? t.getConfirmadoEm().toString() : null)
                .mensagemErro(t.getMensagemErro())
                .build();
    }
}
