package com.joaoribeiro.soldmecapplication.domain.service;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import com.joaoribeiro.soldmecapplication.domain.model.usuario.Usuario;
import com.joaoribeiro.soldmecapplication.domain.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthDomainService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public Usuario authenticateUser(String login, String password) {
        Usuario user = userRepository.findByUsernameOrEmail(login);

        if (user == null) {
            throw new SoldMecException("Usuário não encontrado", "USER_NOT_FOUND", HttpStatus.BAD_REQUEST, "Nenhum usuário foi encontrado para o e-mail ou username informado.");
        }

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new SoldMecException("Senha inválida", "WRONG_PASSWORD", HttpStatus.UNAUTHORIZED, "A senha informada é inválida.");
        }

        return user;
    }
}
