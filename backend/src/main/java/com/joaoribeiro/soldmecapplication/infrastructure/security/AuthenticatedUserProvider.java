package com.joaoribeiro.soldmecapplication.infrastructure.security;

import com.joaoribeiro.soldmecapplication.domain.model.usuario.Usuario;
import com.joaoribeiro.soldmecapplication.domain.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Optional;

/* Provedor de contexto do usuario autenticado */
@Component
@RequiredArgsConstructor
public class AuthenticatedUserProvider {

    private final UserRepository userRepository;

    // Obtem o usuario autenticado atual na sessao
    public Optional<Usuario> getUsuarioAutenticado() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null || auth.getName().isBlank()) {
            return Optional.empty();
        }

        // Buscar usuario por email ou username
        Usuario user = userRepository.findByUsernameOrEmail(auth.getName());
        return Optional.ofNullable(user);
    }

    // Obtem o identificador do funcionario vinculado ao usuario autenticado
    public Optional<Integer> getIdFuncionarioAutenticado() {
        return getUsuarioAutenticado().map(Usuario::getIdFuncionario);
    }

    // Obtem o identificador do perfil do usuario autenticado
    public Optional<Integer> getIdPerfilAutenticado() {
        return getUsuarioAutenticado().map(Usuario::getIdPerfil);
    }

    // Verifica se o usuario atual possui perfil de administrador ou gestor
    public boolean isGestorOuAdmin() {
        return getUsuarioAutenticado()
                .map(u -> u.getIdPerfil() != null && (u.getIdPerfil() == 1 || u.getIdPerfil() == 3))
                .orElse(false);
    }
}
