package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import com.joaoribeiro.soldmecapplication.domain.model.cronograma.Compromisso;
import com.joaoribeiro.soldmecapplication.domain.model.cronograma.CompromissoParticipante;
import com.joaoribeiro.soldmecapplication.domain.model.cronograma.CompromissoParticipanteId;
import com.joaoribeiro.soldmecapplication.domain.model.funcionario.Funcionario;
import com.joaoribeiro.soldmecapplication.domain.repository.CompromissoParticipanteRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.CompromissoRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.FuncionarioRepository;
import com.joaoribeiro.soldmecapplication.web.dto.cronograma.CompromissoDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/* Servico de gestao de compromissos eventos e participantes do cronograma */
@Slf4j
@Service
@RequiredArgsConstructor
public class CompromissoService {

    private final CompromissoRepository compromissoRepository;
    private final CompromissoParticipanteRepository participanteRepository;
    private final FuncionarioRepository funcionarioRepository;
    private final AuditoriaService auditoriaService;

    // Lista compromissos no periodo filtrando por escopo
    @Transactional(readOnly = true)
    public List<CompromissoDTO> listar(LocalDateTime inicio, LocalDateTime fim, Integer idFuncionarioAuth, boolean isGestor) {
        if (inicio == null && fim == null) {
            List<Compromisso> lista = isGestor
                    ? compromissoRepository.findByCanceladoFalseOrderByInicioAsc()
                    : compromissoRepository.findPorFuncionarioNoPeriodo(idFuncionarioAuth, LocalDateTime.now().minusYears(1), LocalDateTime.now().plusYears(2));
            return lista.stream().map(this::toDTO).toList();
        }

        LocalDateTime start = (inicio != null) ? inicio : LocalDateTime.now().minusMonths(6);
        LocalDateTime end = (fim != null) ? fim : LocalDateTime.now().plusYears(1);

        List<Compromisso> lista = isGestor
                ? compromissoRepository.findNoPeriodo(start, end)
                : compromissoRepository.findPorFuncionarioNoPeriodo(idFuncionarioAuth, start, end);

        return lista.stream().map(this::toDTO).toList();
    }

    // Consulta compromisso por id
    @Transactional(readOnly = true)
    public CompromissoDTO buscarPorId(Integer id) {
        Compromisso c = compromissoRepository.findById(id)
                .orElseThrow(() -> new SoldMecException("Compromisso não encontrado", "NOT_FOUND", HttpStatus.NOT_FOUND, "Compromisso não encontrado."));
        return toDTO(c);
    }

    // Cadastra novo compromisso com participantes vinculados
    @Transactional
    public CompromissoDTO criar(CompromissoDTO dto, String autor, Integer idAutor) {
        if (dto.getTitulo() == null || dto.getTitulo().isBlank()) {
            throw new SoldMecException("Título obrigatório", "INVALID_TITLE", HttpStatus.BAD_REQUEST, "Informe o título do compromisso.");
        }
        String strInicio = dto.getInicio();
        String strFim = dto.getFim();
        if (strInicio == null || strInicio.isBlank()) {
            throw new SoldMecException("Datas obrigatórias", "INVALID_DATES", HttpStatus.BAD_REQUEST, "Informe o início e fim do compromisso.");
        }
        if (strFim == null || strFim.isBlank()) {
            strFim = strInicio;
        }

        LocalDateTime dtInicio = parseDateTime(strInicio, "08:00:00");
        LocalDateTime dtFim = parseDateTime(strFim, "09:00:00");

        if (dtFim.isBefore(dtInicio)) {
            throw new SoldMecException("Data final inválida", "INVALID_PERIOD", HttpStatus.BAD_REQUEST, "O fim não pode ser anterior ao início.");
        }
        if (dtFim.isEqual(dtInicio)) {
            dtFim = dtInicio.plusHours(1);
        }

        Compromisso c = Compromisso.builder()
                .titulo(dto.getTitulo().trim())
                .descricao(dto.getDescricao() != null ? dto.getDescricao().trim() : "")
                .inicio(dtInicio)
                .fim(dtFim)
                .tipo(dto.getTipo() != null && !dto.getTipo().isBlank() ? dto.getTipo().trim().toUpperCase() : "REUNIAO")
                .cancelado(false)
                .autor(autor != null ? autor : "GESTOR")
                .idAutor(idAutor)
                .dataCriacao(LocalDateTime.now())
                .build();
        c = compromissoRepository.save(c);

        // Salvar participantes vinculados
        if (dto.getParticipantesIds() != null) {
            for (Integer idFunc : dto.getParticipantesIds()) {
                CompromissoParticipante part = CompromissoParticipante.builder()
                        .id(new CompromissoParticipanteId(c.getIdCompromisso(), idFunc))
                        .confirmado(false)
                        .build();
                participanteRepository.save(part);
            }
        }

        // Registrar auditoria com area valida
        auditoriaService.registrarLogComOrigem(
                autor != null ? autor : "GESTOR",
                7, // Area Sistema
                "Criar Compromisso",
                "INSERT",
                "Compromisso",
                String.valueOf(c.getIdCompromisso()),
                "Compromisso " + c.getTitulo() + " agendado para " + dtInicio,
                "Gestor",
                "Web",
                idAutor,
                null
        );

        return toDTO(c);
    }

    // Atualiza dados e participantes do compromisso
    @Transactional
    public CompromissoDTO atualizar(Integer id, CompromissoDTO dto, String alterador) {
        Compromisso c = compromissoRepository.findById(id)
                .orElseThrow(() -> new SoldMecException("Compromisso não encontrado", "NOT_FOUND", HttpStatus.NOT_FOUND, "Compromisso não encontrado."));

        if (dto.getTitulo() != null && !dto.getTitulo().isBlank()) {
            c.setTitulo(dto.getTitulo().trim());
        }
        if (dto.getDescricao() != null) {
            c.setDescricao(dto.getDescricao().trim());
        }
        if (dto.getInicio() != null && !dto.getInicio().isBlank()) {
            c.setInicio(parseDateTime(dto.getInicio(), "08:00:00"));
        }
        if (dto.getFim() != null && !dto.getFim().isBlank()) {
            c.setFim(parseDateTime(dto.getFim(), "09:00:00"));
        }
        if (dto.getTipo() != null) {
            c.setTipo(dto.getTipo().trim().toUpperCase());
        }

        c.setAlterador(alterador);
        c.setDataAlteracao(LocalDateTime.now());
        c = compromissoRepository.save(c);

        if (dto.getParticipantesIds() != null) {
            participanteRepository.deleteByIdIdCompromisso(c.getIdCompromisso());
            for (Integer idFunc : dto.getParticipantesIds()) {
                CompromissoParticipante part = CompromissoParticipante.builder()
                        .id(new CompromissoParticipanteId(c.getIdCompromisso(), idFunc))
                        .confirmado(false)
                        .build();
                participanteRepository.save(part);
            }
        }

        return toDTO(c);
    }

    // Cancela o compromisso registrando o motivo
    @Transactional
    public void cancelar(Integer id, String motivo, String alterador) {
        Compromisso c = compromissoRepository.findById(id)
                .orElseThrow(() -> new SoldMecException("Compromisso não encontrado", "NOT_FOUND", HttpStatus.NOT_FOUND, "Compromisso não encontrado."));

        c.setCancelado(true);
        c.setMotivoCancelamento(motivo != null ? motivo : "Cancelado pelo gestor");
        c.setAlterador(alterador);
        c.setDataAlteracao(LocalDateTime.now());
        compromissoRepository.save(c);
    }

    // Converte entidade de compromisso em DTO com participantes carregados
    private CompromissoDTO toDTO(Compromisso c) {
        List<CompromissoParticipante> parts = participanteRepository.findByIdIdCompromisso(c.getIdCompromisso());
        List<Integer> ids = new ArrayList<>();
        List<String> nomes = new ArrayList<>();

        for (CompromissoParticipante cp : parts) {
            ids.add(cp.getId().getIdFuncionario());
            funcionarioRepository.findById(cp.getId().getIdFuncionario())
                    .ifPresent(f -> nomes.add(f.getNome()));
        }

        String strInicio = c.getInicio() != null ? c.getInicio().toString() : "";
        String strFim = c.getFim() != null ? c.getFim().toString() : "";

        return CompromissoDTO.builder()
                .id(c.getIdCompromisso())
                .idCompromisso(c.getIdCompromisso())
                .titulo(c.getTitulo())
                .descricao(c.getDescricao())
                .inicio(strInicio)
                .fim(strFim)
                .dataInicio(strInicio)
                .dataFim(strFim)
                .tipo(c.getTipo())
                .cancelado(c.getCancelado())
                .autor(c.getAutor())
                .participantesIds(ids)
                .participantesNomes(nomes)
                .build();
    }

    // Converte string para LocalDateTime com fallback de horario
    private LocalDateTime parseDateTime(String valor, String defaultTime) {
        if (valor == null || valor.isBlank()) return LocalDateTime.now();
        String trimmed = valor.trim();
        if (trimmed.length() == 10) {
            return LocalDateTime.parse(trimmed + "T" + defaultTime);
        }
        if (trimmed.length() == 16) {
            return LocalDateTime.parse(trimmed + ":00");
        }
        return LocalDateTime.parse(trimmed);
    }
}
