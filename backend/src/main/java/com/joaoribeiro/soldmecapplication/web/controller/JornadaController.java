package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.JornadaService;
import com.joaoribeiro.soldmecapplication.application.service.PermissaoService;
import com.joaoribeiro.soldmecapplication.domain.model.jornada.ExcecaoEscala;
import com.joaoribeiro.soldmecapplication.domain.model.jornada.HistoricoPagamentoHora;
import com.joaoribeiro.soldmecapplication.domain.model.jornada.HoraExtra;
import com.joaoribeiro.soldmecapplication.domain.model.jornada.Horario;
import com.joaoribeiro.soldmecapplication.domain.model.jornada.HorarioFuncionario;
import com.joaoribeiro.soldmecapplication.web.dto.jornada.EscalaDiaDTO;
import com.joaoribeiro.soldmecapplication.web.dto.jornada.EstadoOperacionalDTO;
import com.joaoribeiro.soldmecapplication.web.dto.jornada.ResumoEscalaHojeDTO;
import com.joaoribeiro.soldmecapplication.web.dto.jornada.ResumoJornadaPeriodoDTO;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/* Controller de gestao de jornadas escalas estados e horas de trabalho */
@RestController
@RequestMapping("/jornadas")
@RequiredArgsConstructor
public class JornadaController {

    private final JornadaService jornadaService;
    private final PermissaoService permissaoService;

    // Retorna todos os horarios cadastrados
    @GetMapping("/horarios")
    public ResponseEntity<List<Horario>> listarHorarios() {
        return ResponseEntity.ok(jornadaService.listarHorarios());
    }

    // Cadastra um novo horario
    @PostMapping("/horarios")
    public ResponseEntity<Horario> criarHorario(@RequestBody Horario h) {
        // Validar permissao de gestao
        permissaoService.validarPermissao("jornada.gerenciar", null);
        return ResponseEntity.status(HttpStatus.CREATED).body(jornadaService.criarHorario(h));
    }

    // Consulta a escala de um funcionario em uma data especifica
    @GetMapping("/funcionarios/{idFuncionario}/dia")
    public ResponseEntity<EscalaDiaDTO> obterEscalaDia(
            @PathVariable Integer idFuncionario,
            @RequestParam(value = "data", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data
    ) {
        // Validar permissao de escala
        permissaoService.validarPermissao("jornada.verPropria", idFuncionario);
        LocalDate target = data != null ? data : LocalDate.now();
        return ResponseEntity.ok(jornadaService.resolverEscalaNaData(idFuncionario, target));
    }

    // Consulta o resumo de hoje escala e estado operacional
    @GetMapping("/funcionarios/{idFuncionario}/resumo")
    public ResponseEntity<ResumoEscalaHojeDTO> obterResumoHoje(@PathVariable Integer idFuncionario) {
        // Validar permissao de escala
        permissaoService.validarPermissao("jornada.verPropria", idFuncionario);
        ResumoEscalaHojeDTO resumo = jornadaService.obterResumoHoje(idFuncionario);
        if (resumo == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(resumo);
    }

    // Consulta o resumo de jornada e horas em um periodo
    @GetMapping("/funcionarios/{idFuncionario}/periodo")
    public ResponseEntity<ResumoJornadaPeriodoDTO> obterResumoPeriodo(
            @PathVariable Integer idFuncionario,
            @RequestParam(value = "inicio", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(value = "fim", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim
    ) {
        // Validar permissao de escala
        permissaoService.validarPermissao("jornada.verPropria", idFuncionario);
        LocalDate start = inicio != null ? inicio : LocalDate.now().withDayOfMonth(1);
        LocalDate end = fim != null ? fim : LocalDate.now().withDayOfMonth(LocalDate.now().lengthOfMonth());
        return ResponseEntity.ok(jornadaService.calcularResumoPeriodo(idFuncionario, start, end));
    }

    // Consulta o estado operacional em tempo real do funcionario
    @GetMapping("/funcionarios/{idFuncionario}/estado")
    public ResponseEntity<EstadoOperacionalDTO> obterEstadoOperacional(
            @PathVariable Integer idFuncionario
    ) {
        // Validar permissao de escala
        permissaoService.validarPermissao("jornada.verPropria", idFuncionario);
        return ResponseEntity.ok(jornadaService.resolverEstadoOperacional(idFuncionario, LocalDateTime.now()));
    }

    // Consulta a escala padrao semanal do colaborador
    @GetMapping("/funcionarios/{idFuncionario}/escala-padrao")
    public ResponseEntity<List<HorarioFuncionario>> obterEscalaPadrao(@PathVariable Integer idFuncionario) {
        // Validar permissao de escala
        permissaoService.validarPermissao("jornada.verPropria", idFuncionario);
        return ResponseEntity.ok(jornadaService.obterEscalaFuncionario(idFuncionario));
    }

    // Salva a escala padrao semanal de um colaborador
    @PostMapping("/funcionarios/{idFuncionario}/escala-padrao")
    public ResponseEntity<Void> salvarEscalaPadrao(
            @PathVariable Integer idFuncionario,
            @RequestBody List<HorarioFuncionario> escala
    ) {
        // Validar permissao de gestao
        permissaoService.validarPermissao("jornada.gerenciar", null);
        jornadaService.salvarEscalaPadrao(idFuncionario, escala);
        return ResponseEntity.ok().build();
    }

    // Lista excecoes ativas de escala do colaborador
    @GetMapping("/funcionarios/{idFuncionario}/excecoes")
    public ResponseEntity<List<ExcecaoEscala>> listarExcecoes(@PathVariable Integer idFuncionario) {
        // Validar permissao de escala
        permissaoService.validarPermissao("jornada.verPropria", idFuncionario);
        return ResponseEntity.ok(jornadaService.listarExcecoes(idFuncionario));
    }

    // Cadastra uma excecao pontual de escala
    @PostMapping("/funcionarios/{idFuncionario}/excecoes")
    public ResponseEntity<ExcecaoEscala> cadastrarExcecao(
            @PathVariable Integer idFuncionario,
            @RequestBody ExcecaoEscala exc,
            Principal principal
    ) {
        // Validar permissao de gestao
        permissaoService.validarPermissao("jornada.gerenciar", null);
        exc.setIdFuncionario(idFuncionario);
        return ResponseEntity.status(HttpStatus.CREATED).body(
                jornadaService.cadastrarExcecao(exc, principal != null ? principal.getName() : "GESTOR")
        );
    }

    // Cancela uma excecao de escala
    @DeleteMapping("/excecoes/{idExcecao}")
    public ResponseEntity<Void> cancelarExcecao(
            @PathVariable Integer idExcecao,
            @RequestParam(value = "motivo", required = false) String motivo,
            Principal principal
    ) {
        // Validar permissao de gestao
        permissaoService.validarPermissao("jornada.gerenciar", null);
        jornadaService.cancelarExcecao(idExcecao, principal != null ? principal.getName() : "GESTOR", motivo);
        return ResponseEntity.noContent().build();
    }

    // Lanca horas extras para o colaborador
    @PostMapping("/funcionarios/{idFuncionario}/horas-extras")
    public ResponseEntity<HoraExtra> lancarHoraExtra(
            @PathVariable Integer idFuncionario,
            @RequestBody HoraExtra he,
            Principal principal
    ) {
        // Validar permissao de gestao
        permissaoService.validarPermissao("jornada.gerenciar", null);
        he.setIdFuncionario(idFuncionario);
        return ResponseEntity.status(HttpStatus.CREATED).body(
                jornadaService.lancarHoraExtra(he, principal != null ? principal.getName() : "GESTOR")
        );
    }

    // Consulta o historico de valor por hora do colaborador
    @GetMapping("/funcionarios/{idFuncionario}/salario")
    public ResponseEntity<List<HistoricoPagamentoHora>> listarHistoricoSalario(@PathVariable Integer idFuncionario) {
        // Validar permissao de gestao
        permissaoService.validarPermissao("jornada.gerenciar", null);
        return ResponseEntity.ok(jornadaService.listarHistoricoSalario(idFuncionario));
    }

    // Atualiza o valor por hora do funcionario registrando historico
    @PostMapping("/funcionarios/{idFuncionario}/salario")
    public ResponseEntity<Void> atualizarSalario(
            @PathVariable Integer idFuncionario,
            @RequestBody SalarioDTO dto,
            Principal principal
    ) {
        // Validar permissao de gestao
        permissaoService.validarPermissao("jornada.gerenciar", null);
        jornadaService.cadastrarAlteracaoSalario(
                idFuncionario,
                dto.getValor(),
                dto.getInicioVigencia(),
                dto.getMotivo(),
                principal != null ? principal.getName() : "GESTOR"
        );
        return ResponseEntity.ok().build();
    }

    @Getter
    @Setter
    public static class SalarioDTO {
        private BigDecimal valor;
        private LocalDate inicioVigencia;
        private String motivo;
    }
}
