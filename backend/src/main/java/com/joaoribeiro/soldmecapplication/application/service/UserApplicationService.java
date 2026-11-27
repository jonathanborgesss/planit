package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.model.usuario.Usuario;
import com.joaoribeiro.soldmecapplication.domain.repository.UserRepository;
import com.joaoribeiro.soldmecapplication.domain.service.UserDomainService;
import com.joaoribeiro.soldmecapplication.web.dto.user.UserRequestDTO;
import com.joaoribeiro.soldmecapplication.web.dto.user.UserResponseDTO;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class UserApplicationService {

    private final UserRepository userRepository;
    private final UserDomainService userDomainService;

    @Transactional
    public UserResponseDTO createUser(UserRequestDTO userRequest) {
        String login = userRequest.getUsername() != null ? userRequest.getUsername() : userRequest.getEmail();
        userDomainService.verifyIfUsernameExists(login);

        Usuario usuario = userDomainService.createUsuario(userRequest);
        usuario = userRepository.save(usuario);
        log.info("Usuário criado com sucesso em dbo.Usuario: id={}, nome={}, email={}", 
                usuario.getIdUsuario(), usuario.getNome(), usuario.getEmail());

        return UserResponseDTO.builder()
                .id(usuario.getId())
                .username(usuario.getUsername())
                .role(usuario.getRole())
                .personName(usuario.getNome())
                .document(usuario.getEmail())
                .email(usuario.getEmail())
                .phone(userRequest.getPhone())
                .build();
    }
}
