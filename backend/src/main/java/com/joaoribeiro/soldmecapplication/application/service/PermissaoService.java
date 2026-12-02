package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.model.funcionario.Funcionario;
import com.joaoribeiro.soldmecapplication.domain.model.permissao.FuncionarioPermissao;
import com.joaoribeiro.soldmecapplication.domain.model.permissao.PerfilPermissao;
import com.joaoribeiro.soldmecapplication.domain.model.permissao.Permissao;
import com.joaoribeiro.soldmecapplication.domain.model.usuario.Usuario;
import com.joaoribeiro.soldmecapplication.domain.repository.*;
import com.joaoribeiro.soldmecapplication.infrastructure.security.AuthenticatedUserProvider;
import com.joaoribeiro.soldmecapplication.web.dto.permissao.ItemPermissaoDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/* Servico de gestao e verificacao de permissoes granulares */
@Slf4j
@Service
@RequiredArgsConstructor
public class PermissaoService {

    private final PermissaoRepository permissaoRepository;
    private final PerfilPermissaoRepository perfilPermissaoRepository;
    private final FuncionarioPermissaoRepository funcionarioPermissaoRepository;
    private final FuncionarioRepository funcionarioRepository;
    private final UserRepository userRepository;
    private final AuthenticatedUserProvider authProvider;
    private final AuditoriaService auditoriaService;

    // Retorna catalogo completo de permissoes do sistema
    @Transactional(readOnly = true)
    public List<Permissao> listarCatalogo() {
        // Buscar todas permissoes
        return permissaoRepository.findAll();
    }

    // Avalia e retorna o mapa de permissoes resolvidas para um funcionario
    @Transactional(readOnly = true)
    public Map<String, Boolean> obterMapaPermissoes(Integer idFuncionario) {
        // Obter itens detalhados
        List<ItemPermissaoDTO> itens = listarPermissoesFuncionario(idFuncionario);
        Map<String, Boolean> mapa = new HashMap<>();
        for (ItemPermissaoDTO item : itens) {
            mapa.put(item.getCodigo(), item.getConcedida());
        }
        return mapa;
    }

    // Lista todas permissoes de um funcionario com indicacao de concessao e origem
    @Transactional(readOnly = true)
    public List<ItemPermissaoDTO> listarPermissoesFuncionario(Integer idFuncionario) {
        List<Permissao> catalogo = permissaoRepository.findAll();
        List<FuncionarioPermissao> permissoesIndividuais = funcionarioPermissaoRepository.findByIdFuncionario(idFuncionario);
        Map<Integer, Boolean> mapaIndividuais = permissoesIndividuais.stream()
                .collect(Collectors.toMap(FuncionarioPermissao::getIdPermissao, FuncionarioPermissao::getConcedida));

        // Descobrir perfil do usuario vinculado
        Integer idPerfil = userRepository.findByIdFuncionario(idFuncionario)
                .map(Usuario::getIdPerfil)
                .orElse(2);

        List<PerfilPermissao> permissoesPerfil = perfilPermissaoRepository.findByIdIdPerfil(idPerfil);
        Map<Integer, Boolean> mapaPerfil = permissoesPerfil.stream()
                .collect(Collectors.toMap(p -> p.getId().getIdPermissao(), PerfilPermissao::getConcedido));

        List<ItemPermissaoDTO> resultado = new ArrayList<>();
        for (Permissao p : catalogo) {
            boolean concedida;
            String origem;

            // Precedencia individual sobre perfil
            if (mapaIndividuais.containsKey(p.getIdPermissao())) {
                concedida = Boolean.TRUE.equals(mapaIndividuais.get(p.getIdPermissao()));
                origem = concedida ? "INDIVIDUAL_CONCEDIDA" : "INDIVIDUAL_NEGADA";
            } else if (mapaPerfil.containsKey(p.getIdPermissao())) {
                concedida = Boolean.TRUE.equals(mapaPerfil.get(p.getIdPermissao()));
                origem = "PERFIL";
            } else {
                concedida = false;
                origem = "PADRAO_NEGADO";
            }

            resultado.add(ItemPermissaoDTO.builder()
                    .idPermissao(p.getIdPermissao())
                    .codigo(p.getCodigo())
                    .nome(p.getNomePermissao())
                    .modulo(p.getModulo())
                    .descricao(p.getDescricao())
                    .concedida(concedida)
                    .origem(origem)
                    .build());
        }

        return resultado;
    }

    // Verifica se usuario autenticado possui permissao para o recurso alvo
    @Transactional(readOnly = true)
    public boolean possuiPermissao(String codigoPermissao, Integer idFuncionarioAlvo) {
        // Verificar gestor primeiro
        if (authProvider.isGestorOuAdmin()) {
            return true;
        }

        Optional<Integer> optAuthFuncId = authProvider.getIdFuncionarioAutenticado();
        if (optAuthFuncId.isEmpty()) {
            return false;
        }

        Integer authFuncId = optAuthFuncId.get();

        // Validar escopo proprio ou outro
        if (idFuncionarioAlvo != null && !idFuncionarioAlvo.equals(authFuncId)) {
            // Recurso de outro funcionario
            String codigoGeral = codigoPermissao.replace("Propria", "Todas")
                    .replace("Proprio", "Todos")
                    .replace("Proprias", "Todas");
            Map<String, Boolean> mapa = obterMapaPermissoes(authFuncId);
            return Boolean.TRUE.equals(mapa.get(codigoGeral));
        }

        Map<String, Boolean> mapa = obterMapaPermissoes(authFuncId);
        return Boolean.TRUE.equals(mapa.get(codigoPermissao));
    }

    // Exige permissao lancando excecao caso nao concedida
    public void validarPermissao(String codigoPermissao, Integer idFuncionarioAlvo) {
        if (!possuiPermissao(codigoPermissao, idFuncionarioAlvo)) {
            throw new AccessDeniedException("Acesso negado para a permissao: " + codigoPermissao);
        }
    }

    // Atualiza concessoes e negacoes individuais de um funcionario
    @Transactional
    public void atualizarPermissoesFuncionario(Integer idFuncionario, List<ItemPermissaoDTO> permissoes, String autor) {
        Funcionario funcionario = funcionarioRepository.findById(idFuncionario)
                .orElseThrow(() -> new IllegalArgumentException("Funcionario nao encontrado"));

        // Limpar concessoes individuais anteriores
        funcionarioPermissaoRepository.deleteByIdFuncionario(idFuncionario);

        if (permissoes != null) {
            for (ItemPermissaoDTO dto : permissoes) {
                if (dto.getConcedida() != null && dto.getIdPermissao() != null) {
                    FuncionarioPermissao fp = FuncionarioPermissao.builder()
                            .idFuncionario(idFuncionario)
                            .idPermissao(dto.getIdPermissao())
                            .concedida(dto.getConcedida())
                            .build();
                    funcionarioPermissaoRepository.save(fp);
                }
            }
        }

        // Incrementar versao de permissoes
        int versaoAtual = funcionario.getVersaoPermissoes() != null ? funcionario.getVersaoPermissoes() : 1;
        funcionario.setVersaoPermissoes(versaoAtual + 1);
        funcionarioRepository.save(funcionario);

        // Registrar log de auditoria
        auditoriaService.registrarLogComOrigem(
                autor != null ? autor : "SISTEMA",
                3, // Area Funcionarios
                "Atualizar Permissoes",
                "UPDATE",
                "FuncionarioPermissao",
                String.valueOf(idFuncionario),
                "Permissoes atualizadas. Nova versao: " + (versaoAtual + 1),
                "Gestor",
                "Web",
                null,
                null
        );
    }
}
