package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.model.permissao.FuncionarioPermissao;
import com.joaoribeiro.soldmecapplication.domain.model.permissao.PerfilPermissao;
import com.joaoribeiro.soldmecapplication.domain.model.permissao.PerfilPermissaoId;
import com.joaoribeiro.soldmecapplication.domain.model.permissao.Permissao;
import com.joaoribeiro.soldmecapplication.domain.model.usuario.Usuario;
import com.joaoribeiro.soldmecapplication.domain.repository.*;
import com.joaoribeiro.soldmecapplication.infrastructure.security.AuthenticatedUserProvider;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

/* Testes unitarios para precedencia de permissoes individual vs perfil */
@ExtendWith(MockitoExtension.class)
class PermissaoServiceTest {

    @Mock
    private PermissaoRepository permissaoRepository;
    @Mock
    private PerfilPermissaoRepository perfilPermissaoRepository;
    @Mock
    private FuncionarioPermissaoRepository funcionarioPermissaoRepository;
    @Mock
    private FuncionarioRepository funcionarioRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private AuthenticatedUserProvider authProvider;
    @Mock
    private AuditoriaService auditoriaService;

    @InjectMocks
    private PermissaoService permissaoService;

    // Concessao negativa individual deve revogar permissao permitida no perfil
    @Test
    @DisplayName("Concessao individual negativa deve sobrepor permissao concedida no perfil padrao")
    void devePrevalecerConcessaoNegativaSobrePerfil() {
        Integer idFunc = 1;

        Permissao p = Permissao.builder()
                .idPermissao(10)
                .codigo("tarefa.iniciar")
                .nomePermissao("Iniciar Tarefa")
                .modulo("Tarefas")
                .build();

        when(permissaoRepository.findAll()).thenReturn(List.of(p));

        // Individual: negada explicitamente
        FuncionarioPermissao fp = FuncionarioPermissao.builder()
                .idFuncionario(idFunc)
                .idPermissao(10)
                .concedida(false)
                .build();
        when(funcionarioPermissaoRepository.findByIdFuncionario(idFunc)).thenReturn(List.of(fp));

        // Usuario com perfil 2 (Operacional)
        Usuario u = Usuario.builder()
                .idFuncionario(idFunc)
                .idPerfil(2)
                .build();
        when(userRepository.findByIdFuncionario(idFunc)).thenReturn(Optional.of(u));

        // Perfil concede permissao
        PerfilPermissao pp = PerfilPermissao.builder()
                .id(new PerfilPermissaoId(2, 10))
                .concedido(true)
                .build();
        when(perfilPermissaoRepository.findByIdIdPerfil(2)).thenReturn(List.of(pp));

        Map<String, Boolean> mapa = permissaoService.obterMapaPermissoes(idFunc);

        // Prevalencia da negativa individual
        assertFalse(mapa.get("tarefa.iniciar"));
    }

    // Concessao positiva individual concede permissao negada no perfil
    @Test
    @DisplayName("Concessao individual positiva deve sobrepor perfil padrao")
    void devePrevalecerConcessaoPositivaSobrePerfil() {
        Integer idFunc = 2;

        Permissao p = Permissao.builder()
                .idPermissao(20)
                .codigo("estoque.ver")
                .nomePermissao("Ver Estoque")
                .modulo("Estoque")
                .build();

        when(permissaoRepository.findAll()).thenReturn(List.of(p));

        // Individual: concedida explicitamente
        FuncionarioPermissao fp = FuncionarioPermissao.builder()
                .idFuncionario(idFunc)
                .idPermissao(20)
                .concedida(true)
                .build();
        when(funcionarioPermissaoRepository.findByIdFuncionario(idFunc)).thenReturn(List.of(fp));

        Usuario u = Usuario.builder()
                .idFuncionario(idFunc)
                .idPerfil(2)
                .build();
        when(userRepository.findByIdFuncionario(idFunc)).thenReturn(Optional.of(u));

        // Perfil nega a permissao
        PerfilPermissao pp = PerfilPermissao.builder()
                .id(new PerfilPermissaoId(2, 20))
                .concedido(false)
                .build();
        when(perfilPermissaoRepository.findByIdIdPerfil(2)).thenReturn(List.of(pp));

        Map<String, Boolean> mapa = permissaoService.obterMapaPermissoes(idFunc);

        // Prevalencia da positiva individual
        assertTrue(mapa.get("estoque.ver"));
    }

    // Sem concessao individual deve respeitar a configuracao do perfil
    @Test
    @DisplayName("Sem concessao individual deve seguir o perfil do usuario")
    void deveSeguirPerfilSemConcessaoIndividual() {
        Integer idFunc = 3;

        Permissao p = Permissao.builder()
                .idPermissao(30)
                .codigo("relatorio.custos")
                .nomePermissao("Relatorio de Custos")
                .modulo("Relatorios")
                .build();

        when(permissaoRepository.findAll()).thenReturn(List.of(p));
        when(funcionarioPermissaoRepository.findByIdFuncionario(idFunc)).thenReturn(Collections.emptyList());

        Usuario u = Usuario.builder()
                .idFuncionario(idFunc)
                .idPerfil(1) // Gestor
                .build();
        when(userRepository.findByIdFuncionario(idFunc)).thenReturn(Optional.of(u));

        PerfilPermissao pp = PerfilPermissao.builder()
                .id(new PerfilPermissaoId(1, 30))
                .concedido(true)
                .build();
        when(perfilPermissaoRepository.findByIdIdPerfil(1)).thenReturn(List.of(pp));

        Map<String, Boolean> mapa = permissaoService.obterMapaPermissoes(idFunc);

        // Segue perfil
        assertTrue(mapa.get("relatorio.custos"));
    }
}
