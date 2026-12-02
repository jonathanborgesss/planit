package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import com.joaoribeiro.soldmecapplication.domain.model.funcionario.Funcionario;
import com.joaoribeiro.soldmecapplication.domain.model.tarefa.Tarefa;
import com.joaoribeiro.soldmecapplication.domain.model.tarefa.TarefaPausa;
import com.joaoribeiro.soldmecapplication.domain.repository.*;
import com.joaoribeiro.soldmecapplication.web.dto.tarefa.TarefaDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/* Testes unitarios de regras de tarefas fim previsto e pausas */
@ExtendWith(MockitoExtension.class)
class TarefaServiceTest {

    @Mock
    private TarefaRepository tarefaRepository;
    @Mock
    private TarefaMaterialRepository tarefaMaterialRepository;
    @Mock
    private HistoricoTarefaRepository historicoTarefaRepository;
    @Mock
    private FuncionarioRepository funcionarioRepository;
    @Mock
    private MaterialRepository materialRepository;
    @Mock
    private DispositivoService dispositivoService;
    @Mock
    private AuditoriaService auditoriaService;
    @Mock
    private MotivoPausaRepository motivoPausaRepository;
    @Mock
    private TarefaPausaRepository tarefaPausaRepository;
    @Mock
    private JdbcTemplate jdbcTemplate;

    @InjectMocks
    private TarefaService tarefaService;

    // Fim previsto anterior ou igual ao inicio deve lancar excecao
    @Test
    @DisplayName("Deve rejeitar criacao de tarefa com fim previsto anterior ao inicio")
    void deveRejeitarTarefaComFimPrevistoInvalido() {
        Funcionario f = Funcionario.builder()
                .idFuncionario(1)
                .nome("Ana Oliveira")
                .codigoMatricula("FUN001")
                .ativo(true)
                .build();

        when(funcionarioRepository.findByCodigoMatricula("FUN001")).thenReturn(Optional.of(f));

        TarefaDTO dto = TarefaDTO.builder()
                .title("Manutencao")
                .employeeId("FUN001")
                .date("2026-11-27")
                .time("14:00")
                .endDate("2026-11-27")
                .endTime("13:00")
                .priority("normal")
                .build();

        // Fim previsto antes do inicio
        assertThrows(SoldMecException.class, () -> tarefaService.cadastrar(dto));
    }

    // Tarefa em estado adiado nao pode ser iniciada diretamente
    @Test
    @DisplayName("Deve bloquear transicao de tarefa adiada diretamente para em andamento")
    void deveRejeitarInicioDeTarefaAdiada() {
        Tarefa t = Tarefa.builder()
                .idTarefa(100)
                .idStatus(TarefaService.STATUS_DEFERRED)
                .build();

        when(tarefaRepository.findById(100)).thenReturn(Optional.of(t));

        // Rejeicao de inicio de tarefa adiada
        assertThrows(SoldMecException.class, () ->
                tarefaService.atualizarStatus(100, TarefaService.STATUS_IN_PROGRESS, "WEB", "Inicio tentado")
        );
    }

    // Pausa via painel web exige motivo obrigatorio do catalogo
    @Test
    @DisplayName("Pausa via Web sem motivo do catalogo deve lancar excecao")
    void deveExigirMotivoDePausaViaWeb() {
        Tarefa t = Tarefa.builder()
                .idTarefa(200)
                .codigoTarefa("TAR-200")
                .idStatus(TarefaService.STATUS_IN_PROGRESS)
                .idFuncionario(1)
                .build();

        when(tarefaRepository.findById(200)).thenReturn(Optional.of(t));

        // Rejeicao de pausa sem motivo
        assertThrows(SoldMecException.class, () ->
                tarefaService.pausarTarefa(200, null, "Pausa sem motivo", "WEB", null)
        );
    }

    // Pausa com motivo valido deve registrar pausa e atualizar status
    @Test
    @DisplayName("Pausa com motivo valido do catalogo grava registro e altera status")
    void devePausarComSucesso() {
        Tarefa t = Tarefa.builder()
                .idTarefa(300)
                .codigoTarefa("TAR-300")
                .idStatus(TarefaService.STATUS_IN_PROGRESS)
                .idFuncionario(1)
                .build();

        when(tarefaRepository.findById(300)).thenReturn(Optional.of(t));
        when(tarefaPausaRepository.findByIdTarefaAndRetomadaEmIsNull(300)).thenReturn(Optional.empty());

        tarefaService.pausarTarefa(300, 1, "Aguardando pecas", "WEB", null);

        // Verifica insercao da pausa
        verify(tarefaPausaRepository).save(any(TarefaPausa.class));
        verify(jdbcTemplate).update(contains("sp_AtualizarStatusTarefa"), eq(300), eq(TarefaService.STATUS_PAUSED), anyString(), anyString());
    }
}
