package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import com.joaoribeiro.soldmecapplication.domain.model.funcionario.Funcionario;
import com.joaoribeiro.soldmecapplication.domain.model.solicitacao.MensagemSolicitacaoGeral;
import com.joaoribeiro.soldmecapplication.domain.model.solicitacao.SolicitacaoGeral;
import com.joaoribeiro.soldmecapplication.domain.repository.FuncionarioRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.MensagemSolicitacaoGeralRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.SolicitacaoGeralRepository;
import com.joaoribeiro.soldmecapplication.web.dto.solicitacao.SolicitacaoGeralDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/* Servico de gestao de solicitacoes gerais e mensagens */
@Slf4j
@Service
@RequiredArgsConstructor
public class SolicitacaoGeralService {

    private final SolicitacaoGeralRepository solicitacaoRepository;
    private final MensagemSolicitacaoGeralRepository mensagemRepository;
    private final FuncionarioRepository funcionarioRepository;

    // Lista solicitacoes conforme escopo do colaborador ou gestor
    @Transactional(readOnly = true)
    public List<SolicitacaoGeralDTO> listar(Integer idFuncionarioSolicitante, boolean isGestor) {
        List<SolicitacaoGeral> lista = isGestor
                ? solicitacaoRepository.findAllByOrderByDataCriacaoDesc()
                : solicitacaoRepository.findByIdSolicitanteOrderByDataCriacaoDesc(idFuncionarioSolicitante);

        return lista.stream().map(this::toDTO).toList();
    }

    // Busca solicitacao por id validando permissao de acesso
    @Transactional(readOnly = true)
    public SolicitacaoGeralDTO buscarPorId(Integer id, Integer idFuncionarioAuth, boolean isGestor) {
        SolicitacaoGeral sol = solicitacaoRepository.findById(id)
                .orElseThrow(() -> new SoldMecException("Solicitação não encontrada", "NOT_FOUND", HttpStatus.NOT_FOUND, "Solicitação não encontrada."));

        if (!isGestor && !sol.getIdSolicitante().equals(idFuncionarioAuth)) {
            throw new AccessDeniedException("Você não tem permissão para visualizar esta solicitação.");
        }

        return toDTO(sol);
    }

    // Cria nova solicitacao geral e mensagem inicial
    @Transactional
    public SolicitacaoGeralDTO criar(Integer idSolicitante, String assunto, String descricao) {
        if (assunto == null || assunto.isBlank()) {
            throw new SoldMecException("Assunto obrigatório", "INVALID_SUBJECT", HttpStatus.BAD_REQUEST, "Informe o assunto da solicitação.");
        }
        if (descricao == null || descricao.isBlank()) {
            throw new SoldMecException("Descrição obrigatória", "INVALID_DESCRIPTION", HttpStatus.BAD_REQUEST, "Informe a descrição da solicitação.");
        }

        SolicitacaoGeral sol = SolicitacaoGeral.builder()
                .idSolicitante(idSolicitante)
                .assunto(assunto.trim())
                .descricao(descricao.trim())
                .status("ABERTA")
                .dataCriacao(LocalDateTime.now())
                .build();
        sol = solicitacaoRepository.save(sol);

        // Criar mensagem inicial
        MensagemSolicitacaoGeral msg = MensagemSolicitacaoGeral.builder()
                .idSolicitacaoGeral(sol.getIdSolicitacaoGeral())
                .idAutor(idSolicitante)
                .papelAutor("SOLICITANTE")
                .texto(descricao.trim())
                .dataEnvio(LocalDateTime.now())
                .build();
        mensagemRepository.save(msg);

        return toDTO(sol);
    }

    // Registra nova mensagem na conversa da solicitacao
    @Transactional
    public void enviarMensagem(Integer idSolicitacao, Integer idAutor, String papelAutor, String texto) {
        if (texto == null || texto.isBlank()) {
            throw new SoldMecException("Texto obrigatório", "EMPTY_MESSAGE", HttpStatus.BAD_REQUEST, "A mensagem não pode ser vazia.");
        }

        SolicitacaoGeral sol = solicitacaoRepository.findById(idSolicitacao)
                .orElseThrow(() -> new SoldMecException("Solicitação não encontrada", "NOT_FOUND", HttpStatus.NOT_FOUND, "Solicitação não encontrada."));

        MensagemSolicitacaoGeral msg = MensagemSolicitacaoGeral.builder()
                .idSolicitacaoGeral(sol.getIdSolicitacaoGeral())
                .idAutor(idAutor)
                .papelAutor(papelAutor != null ? papelAutor : "SOLICITANTE")
                .texto(texto.trim())
                .dataEnvio(LocalDateTime.now())
                .build();
        mensagemRepository.save(msg);

        // Atualizar status para em analise se aberta
        if ("ABERTA".equals(sol.getStatus()) && "GESTOR".equalsIgnoreCase(papelAutor)) {
            sol.setStatus("EM_ANALISE");
            solicitacaoRepository.save(sol);
        }
    }

    // Altera o status da solicitacao e registra resposta final
    @Transactional
    public void alterarStatus(Integer idSolicitacao, String novoStatus, String resposta, Integer idConcluidoPor) {
        SolicitacaoGeral sol = solicitacaoRepository.findById(idSolicitacao)
                .orElseThrow(() -> new SoldMecException("Solicitação não encontrada", "NOT_FOUND", HttpStatus.NOT_FOUND, "Solicitação não encontrada."));

        sol.setStatus(novoStatus);
        if ("CONCLUIDA".equalsIgnoreCase(novoStatus) || "RECUSADA".equalsIgnoreCase(novoStatus)) {
            sol.setDataConclusao(LocalDateTime.now());
            sol.setIdConcluidoPor(idConcluidoPor);
            sol.setRespostaConclusao(resposta);

            if (resposta != null && !resposta.isBlank()) {
                MensagemSolicitacaoGeral msg = MensagemSolicitacaoGeral.builder()
                        .idSolicitacaoGeral(sol.getIdSolicitacaoGeral())
                        .idAutor(idConcluidoPor)
                        .papelAutor("GESTOR")
                        .texto("Conclusão: " + resposta.trim())
                        .dataEnvio(LocalDateTime.now())
                        .build();
                mensagemRepository.save(msg);
            }
        }

        solicitacaoRepository.save(sol);
    }

    // Converte entidade de solicitacao em DTO com mensagens ordenadas
    private SolicitacaoGeralDTO toDTO(SolicitacaoGeral s) {
        String nomeSolicitante = funcionarioRepository.findById(s.getIdSolicitante())
                .map(Funcionario::getNome)
                .orElse("Funcionário " + s.getIdSolicitante());

        String nomeConcluido = s.getIdConcluidoPor() != null
                ? funcionarioRepository.findById(s.getIdConcluidoPor()).map(Funcionario::getNome).orElse(null)
                : null;

        List<MensagemSolicitacaoGeral> msgs = mensagemRepository.findByIdSolicitacaoGeralOrderByDataEnvioAsc(s.getIdSolicitacaoGeral());
        List<SolicitacaoGeralDTO.MensagemDTO> msgDTOs = new ArrayList<>();

        for (MensagemSolicitacaoGeral m : msgs) {
            String autorNome = funcionarioRepository.findById(m.getIdAutor()).map(Funcionario::getNome).orElse("Autor " + m.getIdAutor());
            msgDTOs.add(SolicitacaoGeralDTO.MensagemDTO.builder()
                    .idMensagem(m.getIdMensagemSolicitacaoGeral())
                    .idAutor(m.getIdAutor())
                    .nomeAutor(autorNome)
                    .papelAutor(m.getPapelAutor())
                    .texto(m.getTexto())
                    .dataEnvio(m.getDataEnvio() != null ? m.getDataEnvio().toString() : "")
                    .build());
        }

        return SolicitacaoGeralDTO.builder()
                .idSolicitacao(s.getIdSolicitacaoGeral())
                .idSolicitante(s.getIdSolicitante())
                .nomeSolicitante(nomeSolicitante)
                .assunto(s.getAssunto())
                .descricao(s.getDescricao())
                .status(s.getStatus())
                .dataCriacao(s.getDataCriacao() != null ? s.getDataCriacao().toString() : "")
                .dataConclusao(s.getDataConclusao() != null ? s.getDataConclusao().toString() : null)
                .concluidoPor(nomeConcluido)
                .respostaConclusao(s.getRespostaConclusao())
                .mensagens(msgDTOs)
                .build();
    }
}
