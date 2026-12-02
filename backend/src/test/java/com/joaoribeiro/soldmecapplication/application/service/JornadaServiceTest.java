package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.model.jornada.*;
import com.joaoribeiro.soldmecapplication.domain.repository.*;
import com.joaoribeiro.soldmecapplication.web.dto.jornada.EscalaDiaDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

/* Testes unitarios para precedencia de escalas calculo de turno e jornada */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class JornadaServiceTest {

    @Mock
    private HorarioRepository horarioRepository;
    @Mock
    private HorarioFuncionarioRepository horarioFuncionarioRepository;
    @Mock
    private ExcecaoEscalaRepository excecaoEscalaRepository;
    @Mock
    private HoraExtraRepository horaExtraRepository;
    @Mock
    private FeriadoRepository feriadoRepository;
    @Mock
    private FeriasRepository feriasRepository;
    @Mock
    private EstadoFuncionarioRepository estadoFuncionarioRepository;
    @Mock
    private HistoricoEstadoFuncionarioRepository historicoEstadoRepository;
    @Mock
    private HistoricoPagamentoHoraRepository historicoPagamentoRepository;
    @Mock
    private FuncionarioRepository funcionarioRepository;
    @Mock
    private TarefaRepository tarefaRepository;
    @Mock
    private AuditoriaService auditoriaService;

    @InjectMocks
    private JornadaService jornadaService;

    private final LocalDate dataTeste = LocalDate.of(2026, 11, 27);
    private final Integer idFunc = 1;

    // Configura stubs comuns para testes de precedencia
    @BeforeEach
    void setUp() {
        when(horaExtraRepository.findByIdFuncionarioAndDataExtraBetween(anyInt(), any(), any()))
                .thenReturn(Collections.emptyList());
    }

    // Ferias ativas devem sobrepor qualquer outra escala ou excecao
    @Test
    @DisplayName("Ferias tem maior precedencia que excecao feriado e escala padrao")
    void devePrevalecerFerias() {
        Ferias ferias = Ferias.builder()
                .idFerias(10)
                .idFuncionario(idFunc)
                .dataInicio(dataTeste.minusDays(5))
                .dataFim(dataTeste.plusDays(5))
                .cancelada(false)
                .build();

        when(feriasRepository.findAtivasNaData(idFunc, dataTeste)).thenReturn(Optional.of(ferias));

        EscalaDiaDTO resultado = jornadaService.resolverEscalaNaData(idFunc, dataTeste);

        // Prevalencia de ferias
        assertEquals("FERIAS", resultado.getType());
        assertEquals(0, resultado.getPlannedMinutes());
    }

    // Excecao pontual deve sobrepor feriado e escala padrao
    @Test
    @DisplayName("Excecao de escala pontual tem precedencia sobre feriado e escala padrao")
    void devePrevalecerExcecaoSobreFeriado() {
        when(feriasRepository.findAtivasNaData(idFunc, dataTeste)).thenReturn(Optional.empty());

        ExcecaoEscala exc = ExcecaoEscala.builder()
                .idExcecaoEscala(20)
                .idFuncionario(idFunc)
                .dataExcecao(dataTeste)
                .tipoExcecao("FOLGA")
                .motivo("Folga abonada acordada com a gerencia")
                .ativa(true)
                .build();

        when(excecaoEscalaRepository.findByIdFuncionarioAndDataExcecaoAndAtivaTrue(idFunc, dataTeste))
                .thenReturn(Optional.of(exc));

        EscalaDiaDTO resultado = jornadaService.resolverEscalaNaData(idFunc, dataTeste);

        // Prevalencia da excecao
        assertEquals("FOLGA", resultado.getType());
        assertEquals(0, resultado.getPlannedMinutes());
    }

    // Feriado cadastrado deve sobrepor o turno da escala padrao
    @Test
    @DisplayName("Feriado tem precedencia sobre escala padrao da semana")
    void devePrevalecerFeriadoSobreEscalaPadrao() {
        when(feriasRepository.findAtivasNaData(idFunc, dataTeste)).thenReturn(Optional.empty());
        when(excecaoEscalaRepository.findByIdFuncionarioAndDataExcecaoAndAtivaTrue(idFunc, dataTeste))
                .thenReturn(Optional.empty());

        Feriado feriado = Feriado.builder()
                .idFeriado(30)
                .dataFeriado(dataTeste)
                .descricao("Feriado Municipal")
                .abrangencia("MUNICIPAL")
                .ativo(true)
                .build();

        when(feriadoRepository.findByDataFeriadoAndAtivoTrue(dataTeste)).thenReturn(Optional.of(feriado));

        EscalaDiaDTO resultado = jornadaService.resolverEscalaNaData(idFunc, dataTeste);

        // Prevalencia do feriado
        assertEquals("FERIADO", resultado.getType());
        assertEquals(0, resultado.getPlannedMinutes());
    }

    // Escala padrao calcula minutos planejados descontando o almoco
    @Test
    @DisplayName("Escala padrao calcula minutos de trabalho descontando intervalo de almoco")
    void deveCalcularMinutosPlanejadosDescontandoAlmoco() {
        when(feriasRepository.findAtivasNaData(idFunc, dataTeste)).thenReturn(Optional.empty());
        when(excecaoEscalaRepository.findByIdFuncionarioAndDataExcecaoAndAtivaTrue(idFunc, dataTeste))
                .thenReturn(Optional.empty());
        when(feriadoRepository.findByDataFeriadoAndAtivoTrue(dataTeste)).thenReturn(Optional.empty());

        Horario h = Horario.builder()
                .idHorario(1)
                .nome("Comercial 8h")
                .horaInicioTurno(LocalTime.of(8, 0))
                .horaInicioAlmoco(LocalTime.of(12, 0))
                .duracaoAlmocoMinutos(60)
                .horaFimTurno(LocalTime.of(17, 0))
                .ativo(true)
                .build();

        HorarioFuncionario hf = HorarioFuncionario.builder()
                .idFuncionario(idFunc)
                .diaSemana(dataTeste.getDayOfWeek().getValue())
                .idHorario(1)
                .dataInicioVigencia(dataTeste.minusMonths(1))
                .build();

        when(horarioFuncionarioRepository.findVigenteNaData(eq(idFunc), anyInt(), eq(dataTeste)))
                .thenReturn(List.of(hf));
        when(horarioRepository.findById(1)).thenReturn(Optional.of(h));

        EscalaDiaDTO resultado = jornadaService.resolverEscalaNaData(idFunc, dataTeste);

        // 9h de intervalo menos 1h de almoco igual 480 min
        assertEquals("TRABALHO", resultado.getType());
        assertEquals(480, resultado.getPlannedMinutes());
    }

    // Turno noturno que cruza a meia noite calcula duracao corretamente
    @Test
    @DisplayName("Turno noturno calcula duracao corretamente ao cruzar meia noite")
    void deveCalcularTurnoNoturno() {
        when(feriasRepository.findAtivasNaData(idFunc, dataTeste)).thenReturn(Optional.empty());
        when(excecaoEscalaRepository.findByIdFuncionarioAndDataExcecaoAndAtivaTrue(idFunc, dataTeste))
                .thenReturn(Optional.empty());
        when(feriadoRepository.findByDataFeriadoAndAtivoTrue(dataTeste)).thenReturn(Optional.empty());

        // 22:00 as 06:00 = 8 horas, 60 min de almoco = 7 horas (420 min)
        Horario noturno = Horario.builder()
                .idHorario(2)
                .nome("Turno Noturno")
                .horaInicioTurno(LocalTime.of(22, 0))
                .horaInicioAlmoco(LocalTime.of(2, 0))
                .duracaoAlmocoMinutos(60)
                .horaFimTurno(LocalTime.of(6, 0))
                .ativo(true)
                .build();

        HorarioFuncionario hf = HorarioFuncionario.builder()
                .idFuncionario(idFunc)
                .diaSemana(dataTeste.getDayOfWeek().getValue())
                .idHorario(2)
                .dataInicioVigencia(dataTeste.minusMonths(1))
                .build();

        when(horarioFuncionarioRepository.findVigenteNaData(eq(idFunc), anyInt(), eq(dataTeste)))
                .thenReturn(List.of(hf));
        when(horarioRepository.findById(2)).thenReturn(Optional.of(noturno));

        EscalaDiaDTO resultado = jornadaService.resolverEscalaNaData(idFunc, dataTeste);

        // Turno noturno 420 minutos
        assertEquals("TRABALHO", resultado.getType());
        assertEquals(420, resultado.getPlannedMinutes());
    }
}
