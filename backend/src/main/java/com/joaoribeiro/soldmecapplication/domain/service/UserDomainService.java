package com.joaoribeiro.soldmecapplication.domain.service;

import com.joaoribeiro.soldmecapplication.domain.exception.user.UserAlreadyExistsException;
import com.joaoribeiro.soldmecapplication.domain.model.usuario.Usuario;
import com.joaoribeiro.soldmecapplication.domain.repository.UserRepository;
import com.joaoribeiro.soldmecapplication.web.dto.user.UserRequestDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class UserDomainService {

    private final PasswordEncoder passwordEncoder;
    private final UserRepository userRepository;

    public Usuario createUsuario(UserRequestDTO userRequest) {
        Integer idPerfil = "ADMIN".equalsIgnoreCase(userRequest.getRole()) ? 1 : 2;
        return Usuario.builder()
                .idEmpresa(1)
                .nome(userRequest.getName() != null ? userRequest.getName() : userRequest.getUsername())
                .email(userRequest.getEmail() != null ? userRequest.getEmail() : userRequest.getUsername())
                .senhaHash(passwordEncoder.encode(userRequest.getPassword()))
                .idPerfil(idPerfil)
                .ativo(true)
                .dataCadastro(LocalDateTime.now())
                .build();
    }

    public void verifyIfUsernameExists(String username) {
        boolean isUserExists = userRepository.existsByUsernameOrEmail(username);
        if (isUserExists) {
            throw new UserAlreadyExistsException(username);
        }
    }
}
