package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.model.funcionario.Funcionario;
import com.joaoribeiro.soldmecapplication.domain.model.jornada.*;
import com.joaoribeiro.soldmecapplication.domain.model.tarefa.Tarefa;
import com.joaoribeiro.soldmecapplication.domain.repository.*;
import com.joaoribeiro.soldmecapplication.web.dto.jornada.EscalaDiaDTO;
import com.joaoribeiro.soldmecapplication.web.dto.jornada.EstadoOperacionalDTO;
import com.joaoribeiro.soldmecapplication.web.dto.jornada.ResumoEscalaHojeDTO;
import com.joaoribeiro.soldmecapplication.web.dto.jornada.ResumoJornadaPeriodoDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

/* Servico de gestao de jornadas escalas excecoes e estados operacionais */
@Slf4j
@Service
@RequiredArgsConstructor
public class JornadaService {

    private final HorarioRepository horarioRepository;
    private final HorarioFuncionarioRepository horarioFuncionarioRepository;
    private final ExcecaoEscalaRepository excecaoEscalaRepository;
    private final HoraExtraRepository horaExtraRepository;
    private final FeriadoRepository feriadoRepository;
    private final FeriasRepository feriasRepository;
    private final EstadoFuncionarioRepository estadoFuncionarioRepository;
    private final HistoricoEstadoFuncionarioRepository historicoEstadoRepository;
    private final HistoricoPagamentoHoraRepository historicoPagamentoRepository;
    private final FuncionarioRepository funcionarioRepository;
    private final TarefaRepository tarefaRepository;
    private final AuditoriaService auditoriaService;

    // Retorna todos os horarios de trabalho cadastrados
    @Transactional(readOnly = true)
    public List<Horario> listarHorarios() {
        // Buscar horarios ativos
        return horarioRepository.findByAtivoTrue();
    }

    // Cadastra um novo horario no sistema
    @Transactional
    public Horario criarHorario(Horario h) {
        h.setAtivo(true);
        if (h.getIdEmpresa() == null) {
            h.setIdEmpresa(1);
        }
        // Persistir novo horario
        return horarioRepository.save(h);
    }

    // Resolve a jornada de um funcionario em uma data especifica com precedencia
    @Transactional(readOnly = true)
    public EscalaDiaDTO resolverEscalaNaData(Integer idFuncionario, LocalDate data) {
        int diaSemana = data.getDayOfWeek().getValue();

        // 1 Precedencia ferias ativas
        Optional<Ferias> optFerias = feriasRepository.findAtivasNaData(idFuncionario, data);
        if (optFerias.isPresent()) {
            return EscalaDiaDTO.builder()
                    .date(data)
                    .dayOfWeek(diaSemana)
                    .type("FERIAS")
                    .description("Férias remuneradas")
                    .plannedMinutes(0)
                    .overtimeMinutes(0)
                    .build();
        }

        // 2 Precedencia excecao pontual
        Optional<ExcecaoEscala> optExcecao = excecaoEscalaRepository
                .findByIdFuncionarioAndDataExcecaoAndAtivaTrue(idFuncionario, data);
        if (optExcecao.isPresent()) {
            ExcecaoEscala exc = optExcecao.get();
            if ("FOLGA".equalsIgnoreCase(exc.getTipoExcecao())) {
                return EscalaDiaDTO.builder()
                        .date(data)
                        .dayOfWeek(diaSemana)
                        .type("FOLGA")
                        .description("Folga compensatória: " + exc.getMotivo())
                        .plannedMinutes(0)
                        .overtimeMinutes(calcularMinutosExtras(idFuncionario, data))
                        .build();
            }

            // Excecao com trabalho
            Horario horarioSub = null;
            if (exc.getIdHorarioSubstituto() != null) {
                horarioSub = horarioRepository.findById(exc.getIdHorarioSubstituto()).orElse(null);
            }

            int plannedMin = horarioSub != null ? calcularMinutosTurno(horarioSub) : 480;
            return EscalaDiaDTO.builder()
                    .date(data)
                    .dayOfWeek(diaSemana)
                    .type("EXCECAO")
                    .description(exc.getMotivo())
                    .idHorario(horarioSub != null ? horarioSub.getIdHorario() : null)
                    .scheduleName(horarioSub != null ? horarioSub.getNome() : "Exceção")
                    .startTime(horarioSub != null ? horarioSub.getHoraInicioTurno() : LocalTime.of(8, 0))
                    .lunchStartTime(horarioSub != null ? horarioSub.getHoraInicioAlmoco() : LocalTime.of(12, 0))
                    .lunchDurationMinutes(horarioSub != null ? horarioSub.getDuracaoAlmocoMinutos() : 60)
                    .endTime(horarioSub != null ? horarioSub.getHoraFimTurno() : LocalTime.of(17, 0))
                    .plannedMinutes(plannedMin)
                    .overtimeMinutes(calcularMinutosExtras(idFuncionario, data))
                    .build();
        }

        // 3 Precedencia feriado ativo
        Optional<Feriado> optFeriado = feriadoRepository.findByDataFeriadoAndAtivoTrue(data);
        if (optFeriado.isPresent()) {
            return EscalaDiaDTO.builder()
                    .date(data)
                    .dayOfWeek(diaSemana)
                    .type("FERIADO")
                    .description("Feriado: " + optFeriado.get().getDescricao())
                    .plannedMinutes(0)
                    .overtimeMinutes(calcularMinutosExtras(idFuncionario, data))
                    .build();
        }

        // 4 Precedencia escala padrao
        List<HorarioFuncionario> escalasVigentes = horarioFuncionarioRepository.findVigenteNaData(idFuncionario, diaSemana, data);
        if (!escalasVigentes.isEmpty()) {
            HorarioFuncionario hf = escalasVigentes.get(0);
            if (hf.getIdHorario() == null) {
                // Folga cadastrada na escala
                return EscalaDiaDTO.builder()
                        .date(data)
                        .dayOfWeek(diaSemana)
                        .type("FOLGA")
                        .description("Folga semanal")
                        .plannedMinutes(0)
                        .overtimeMinutes(calcularMinutosExtras(idFuncionario, data))
                        .build();
            }

            Optional<Horario> optHorario = horarioRepository.findById(hf.getIdHorario());
            if (optHorario.isPresent()) {
                Horario h = optHorario.get();
                return EscalaDiaDTO.builder()
                        .date(data)
                        .dayOfWeek(diaSemana)
                        .type("TRABALHO")
                        .description("Turno " + h.getNome())
                        .idHorario(h.getIdHorario())
                        .scheduleName(h.getNome())
                        .startTime(h.getHoraInicioTurno())
                        .lunchStartTime(h.getHoraInicioAlmoco())
                        .lunchDurationMinutes(h.getDuracaoAlmocoMinutos())
                        .endTime(h.getHoraFimTurno())
                        .plannedMinutes(calcularMinutosTurno(h))
                        .overtimeMinutes(calcularMinutosExtras(idFuncionario, data))
                        .build();
            }
        }

        // 5 Padrao sem escala
        return EscalaDiaDTO.builder()
                .date(data)
                .dayOfWeek(diaSemana)
                .type("FOLGA")
                .description("Sem escala cadastrada")
                .plannedMinutes(0)
                .overtimeMinutes(calcularMinutosExtras(idFuncionario, data))
                .build();
    }

    // Retorna o resumo diario de hoje do funcionario
    @Transactional(readOnly = true)
    public ResumoEscalaHojeDTO obterResumoHoje(Integer idFuncionario) {
        if (idFuncionario == null) {
            return null;
        }

        Funcionario func = funcionarioRepository.findById(idFuncionario).orElse(null);
        if (func == null) {
            return null;
        }

        LocalDate hoje = LocalDate.now();
        EscalaDiaDTO escalaHoje = resolverEscalaNaData(idFuncionario, hoje);
        EstadoOperacionalDTO estado = resolverEstadoOperacional(idFuncionario, LocalDateTime.now());

        // Buscar feriados nos proximos sessenta dias
        List<Feriado> feriados = feriadoRepository.findByDataFeriadoBetweenAndAtivoTrue(hoje, hoje.plusDays(60));
        List<ResumoEscalaHojeDTO.FeriadoDTO> feriadosDTO = new ArrayList<>();
        if (feriados != null) {
            for (Feriado f : feriados) {
                feriadosDTO.add(ResumoEscalaHojeDTO.FeriadoDTO.builder()
                        .nome(f.getDescricao())
                        .data(f.getDataFeriado() != null ? f.getDataFeriado().toString() : "")
                        .tipo(f.getAbrangencia())
                        .build());
            }
        }

        return ResumoEscalaHojeDTO.builder()
                .estadoOperacional(estado)
                .escalaHoje(escalaHoje)
                .feriadosProximos(feriadosDTO)
                .build();
    }

    // Calcula resumo da jornada com horas previstas e apuradas em um periodo
    @Transactional(readOnly = true)
    public ResumoJornadaPeriodoDTO calcularResumoPeriodo(Integer idFuncionario, LocalDate inicio, LocalDate fim) {
        Funcionario func = funcionarioRepository.findById(idFuncionario)
                .orElseThrow(() -> new IllegalArgumentException("Funcionario nao encontrado"));

        List<EscalaDiaDTO> dias = new ArrayList<>();
        int totalMinutosPrevistos = 0;
        int totalMinutosExtras = 0;

        LocalDate atual = inicio;
        while (!atual.isAfter(fim)) {
            // Resolver cada dia sequencialmente
            EscalaDiaDTO dia = resolverEscalaNaData(idFuncionario, atual);
            dias.add(dia);
            totalMinutosPrevistos += dia.getPlannedMinutes() != null ? dia.getPlannedMinutes() : 0;
            totalMinutosExtras += dia.getOvertimeMinutes() != null ? dia.getOvertimeMinutes() : 0;
            atual = atual.plusDays(1);
        }

        // Calcular tempo trabalhado em tarefas concluidas no periodo
        List<Tarefa> tarefas = tarefaRepository.findByIdFuncionario(idFuncionario);
        long tempoTotalTarefasMs = 0;
        for (Tarefa t : tarefas) {
            if (t.getDataProgramada() != null && !t.getDataProgramada().isBefore(inicio) && !t.getDataProgramada().isAfter(fim)) {
                tempoTotalTarefasMs += (t.getTempoDecorridoMs() != null) ? t.getTempoDecorridoMs() : 0;
            }
        }

        double horasTrabalhadas = tempoTotalTarefasMs / 3600000.0;
        double horasPrevistas = totalMinutosPrevistos / 60.0;
        double horasExtras = totalMinutosExtras / 60.0;

        // Buscar taxa horaria vigente
        double valorHora = buscarValorHoraVigente(idFuncionario, fim);
        double custoEstimado = (horasTrabalhadas > 0 ? horasTrabalhadas : horasPrevistas) * valorHora;

        return ResumoJornadaPeriodoDTO.builder()
                .idFuncionario(idFuncionario)
                .employeeName(func.getNome())
                .startDate(inicio)
                .endDate(fim)
                .totalPlannedHours(Math.round(horasPrevistas * 100.0) / 100.0)
                .totalWorkedHours(Math.round(horasTrabalhadas * 100.0) / 100.0)
                .totalOvertimeHours(Math.round(horasExtras * 100.0) / 100.0)
                .hourlyRate(valorHora)
                .estimatedCost(Math.round(custoEstimado * 100.0) / 100.0)
                .days(dias)
                .build();
    }

    // Determina o estado operacional em tempo real do colaborador
    @Transactional
    public EstadoOperacionalDTO resolverEstadoOperacional(Integer idFuncionario, LocalDateTime instante) {
        Funcionario func = funcionarioRepository.findById(idFuncionario)
                .orElseThrow(() -> new IllegalArgumentException("Funcionario nao encontrado"));

        LocalDate data = instante.toLocalDate();
        LocalTime hora = instante.toLocalTime();

        // 1 Tarefa em andamento
        List<Tarefa> tarefasFunc = tarefaRepository.findByIdFuncionario(idFuncionario);
        Optional<Tarefa> tarefaAtiva = tarefasFunc.stream()
                .filter(t -> t.getIdStatus() != null && t.getIdStatus() == 5) // 5 IN_PROGRESS
                .findFirst();

        if (tarefaAtiva.isPresent()) {
            Tarefa t = tarefaAtiva.get();
            return atualizarEConstruirEstado(idFuncionario, func.getNome(), 1, "Trabalhando", t.getIdTarefa(), t.getTitulo(), instante);
        }

        // 2 Avaliar dia na escala
        EscalaDiaDTO escala = resolverEscalaNaData(idFuncionario, data);
        if ("FERIAS".equals(escala.getType())) {
            return atualizarEConstruirEstado(idFuncionario, func.getNome(), 5, "Em férias remuneradas", null, null, instante);
        }
        if ("FOLGA".equals(escala.getType()) || "FERIADO".equals(escala.getType())) {
            return atualizarEConstruirEstado(idFuncionario, func.getNome(), 4, "Em folga", null, null, instante);
        }

        // 3 Avaliar turno e intervalo
        if (escala.getStartTime() != null && escala.getEndTime() != null) {
            LocalTime inicioAlmoco = escala.getLunchStartTime() != null ? escala.getLunchStartTime() : LocalTime.of(12, 0);
            int duracaoAlmoco = escala.getLunchDurationMinutes() != null ? escala.getLunchDurationMinutes() : 60;
            LocalTime fimAlmoco = inicioAlmoco.plusMinutes(duracaoAlmoco);

            // Verificar se esta no almoco
            if (!hora.isBefore(inicioAlmoco) && hora.isBefore(fimAlmoco)) {
                return atualizarEConstruirEstado(idFuncionario, func.getNome(), 3, "Em horário de almoço", null, null, instante);
            }

            // Verificar se esta dentro do turno
            boolean noTurno;
            if (escala.getEndTime().isAfter(escala.getStartTime())) {
                noTurno = !hora.isBefore(escala.getStartTime()) && hora.isBefore(escala.getEndTime());
            } else {
                // Turno noturno atravessa meia noite
                noTurno = !hora.isBefore(escala.getStartTime()) || hora.isBefore(escala.getEndTime());
            }

            if (noTurno) {
                return atualizarEConstruirEstado(idFuncionario, func.getNome(), 1, "Trabalhando", null, null, instante);
            }
        }

        // Fora do expediente
        return atualizarEConstruirEstado(idFuncionario, func.getNome(), 2, "Fora do expediente", null, null, instante);
    }

    // Salva escala padrao semanal de um colaborador
    @Transactional
    public void salvarEscalaPadrao(Integer idFuncionario, List<HorarioFuncionario> escala) {
        if (escala == null) return;
        for (HorarioFuncionario item : escala) {
            item.setIdFuncionario(idFuncionario);
            if (item.getDataInicioVigencia() == null) {
                item.setDataInicioVigencia(LocalDate.now());
            }
            horarioFuncionarioRepository.save(item);
        }
    }

    // Retorna a escala semanal cadastrada para o funcionario
    @Transactional(readOnly = true)
    public List<HorarioFuncionario> obterEscalaFuncionario(Integer idFuncionario) {
        return horarioFuncionarioRepository.findByIdFuncionario(idFuncionario);
    }

    // Lista excecoes ativas de escala do colaborador
    @Transactional(readOnly = true)
    public List<ExcecaoEscala> listarExcecoes(Integer idFuncionario) {
        return excecaoEscalaRepository.findByIdFuncionarioAndAtivaTrue(idFuncionario);
    }

    // Lista historico de pagamento por hora do colaborador
    @Transactional(readOnly = true)
    public List<HistoricoPagamentoHora> listarHistoricoSalario(Integer idFuncionario) {
        return historicoPagamentoRepository.findByIdFuncionarioOrderByDataInicioVigenciaDesc(idFuncionario);
    }

    // Cadastra uma nova excecao de escala
    @Transactional
    public ExcecaoEscala cadastrarExcecao(ExcecaoEscala exc, String autor) {
        exc.setAtiva(true);
        exc.setCriadoPor(autor != null ? autor : "GESTOR");
        exc.setDataCriacao(LocalDateTime.now());
        return excecaoEscalaRepository.save(exc);
    }

    // Cancela uma excecao de escala existente
    @Transactional
    public void cancelarExcecao(Integer idExcecao, String canceladoPor, String motivo) {
        excecaoEscalaRepository.findById(idExcecao).ifPresent(e -> {
            e.setAtiva(false);
            e.setCanceladoPor(canceladoPor != null ? canceladoPor : "GESTOR");
            e.setDataCancelamento(LocalDateTime.now());
            excecaoEscalaRepository.save(e);
        });
    }

    // Lanca horas extras para o colaborador
    @Transactional
    public HoraExtra lancarHoraExtra(HoraExtra he, String autor) {
        he.setAutor(autor != null ? autor : "GESTOR");
        he.setDataCriacao(LocalDateTime.now());
        if (he.getAdicionalPercentual() == null) {
            he.setAdicionalPercentual(BigDecimal.valueOf(50.00));
        }
        return horaExtraRepository.save(he);
    }

    // Lanca ou atualiza novo pagamento por hora do colaborador
    @Transactional
    public HistoricoPagamentoHora cadastrarAlteracaoSalario(
            Integer idFuncionario,
            BigDecimal valor,
            LocalDate inicioVigencia,
            String motivo,
            String autor
    ) {
        Funcionario f = funcionarioRepository.findById(idFuncionario)
                .orElseThrow(() -> new IllegalArgumentException("Funcionario nao encontrado"));

        f.setPagamentoHora(valor);
        funcionarioRepository.save(f);

        HistoricoPagamentoHora hist = HistoricoPagamentoHora.builder()
                .idFuncionario(idFuncionario)
                .valor(valor)
                .dataInicioVigencia(inicioVigencia != null ? inicioVigencia : LocalDate.now())
                .autor(autor != null ? autor : "GESTOR")
                .motivo(motivo != null ? motivo : "Reajuste salarial")
                .dataCriacao(LocalDateTime.now())
                .build();

        return historicoPagamentoRepository.save(hist);
    }

    // Calcula a duracao util do turno em minutos descontando o almoco
    private int calcularMinutosTurno(Horario h) {
        long duracaoTurnoMinutos;
        if (h.getHoraFimTurno().isAfter(h.getHoraInicioTurno())) {
            duracaoTurnoMinutos = Duration.between(h.getHoraInicioTurno(), h.getHoraFimTurno()).toMinutes();
        } else {
            duracaoTurnoMinutos = Duration.between(h.getHoraInicioTurno(), LocalTime.MAX).toMinutes() + 1
                    + Duration.between(LocalTime.MIN, h.getHoraFimTurno()).toMinutes();
        }

        int almoco = h.getDuracaoAlmocoMinutos() != null ? h.getDuracaoAlmocoMinutos() : 0;
        return (int) Math.max(0, duracaoTurnoMinutos - almoco);
    }

    // Soma minutos de horas extras registradas na data
    private int calcularMinutosExtras(Integer idFuncionario, LocalDate data) {
        List<HoraExtra> extras = horaExtraRepository.findByIdFuncionarioAndDataExtraBetween(idFuncionario, data, data);
        int soma = 0;
        for (HoraExtra he : extras) {
            soma += he.getMinutos() != null ? he.getMinutos() : 0;
        }
        return soma;
    }

    // Busca o valor por hora vigente na data
    private double buscarValorHoraVigente(Integer idFuncionario, LocalDate data) {
        List<HistoricoPagamentoHora> list = historicoPagamentoRepository.findVigenteNaData(idFuncionario, data);
        if (!list.isEmpty() && list.get(0).getValor() != null) {
            return list.get(0).getValor().doubleValue();
        }
        return funcionarioRepository.findById(idFuncionario)
                .map(f -> f.getPagamentoHora() != null ? f.getPagamentoHora().doubleValue() : 0.0)
                .orElse(0.0);
    }

    // Registra transicao de estado e monta DTO de retorno
    private EstadoOperacionalDTO atualizarEConstruirEstado(
            Integer idFuncionario,
            String nome,
            int idEstado,
            String descricao,
            Integer idTarefa,
            String tituloTarefa,
            LocalDateTime instante
    ) {
        // Gravar no historico apenas se mudou de estado
        var ultimo = historicoEstadoRepository.findFirstByIdFuncionarioOrderByInstanteDesc(idFuncionario);
        if (ultimo.isEmpty() || !Objects.equals(ultimo.get().getIdEstadoNovo(), idEstado)) {
            HistoricoEstadoFuncionario novo = HistoricoEstadoFuncionario.builder()
                    .idFuncionario(idFuncionario)
                    .idEstadoAnterior(ultimo.map(HistoricoEstadoFuncionario::getIdEstadoNovo).orElse(null))
                    .idEstadoNovo(idEstado)
                    .instante(instante)
                    .origem("CALCULADO")
                    .detalhes(descricao)
                    .build();
            historicoEstadoRepository.save(novo);
        }

        return EstadoOperacionalDTO.builder()
                .idFuncionario(idFuncionario)
                .employeeName(nome)
                .idEstado(idEstado)
                .estado(descricao)
                .activeTaskId(idTarefa)
                .activeTaskTitle(tituloTarefa)
                .since(instante)
                .build();
    }
}
