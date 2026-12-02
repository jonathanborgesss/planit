package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import com.joaoribeiro.soldmecapplication.domain.model.preferencia.UsuarioPreferencia;
import com.joaoribeiro.soldmecapplication.domain.model.usuario.Usuario;
import com.joaoribeiro.soldmecapplication.domain.repository.UserRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.UsuarioPreferenciaRepository;
import com.joaoribeiro.soldmecapplication.domain.service.AuthDomainService;
import com.joaoribeiro.soldmecapplication.infrastructure.util.JwtUtil;
import com.joaoribeiro.soldmecapplication.web.dto.auth.AuthRequestDTO;
import com.joaoribeiro.soldmecapplication.web.dto.auth.AuthResponseDTO;
import com.joaoribeiro.soldmecapplication.web.dto.auth.RegisterRequestDTO;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
public class AuthApplicationService {

    private final AuthDomainService authDomainService;
    private final UserRepository userRepository;
    private final UsuarioPreferenciaRepository preferenciaRepository;
    private final AuditoriaService auditoriaService;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public static final String EMPRESA_UNICA = "SoldMec LTDA";

    public AuthResponseDTO authenticateUser(AuthRequestDTO authRequestDTO) {
        log.info("Iniciada a autenticação do usuário={}", authRequestDTO.getUsername());
        try {
            Usuario user = authDomainService.authenticateUser(authRequestDTO.getUsername(), authRequestDTO.getPassword());
            log.info("Finalizada a autenticação do usuário={}", authRequestDTO.getUsername());

            String token = jwtUtil.generateToken(user.getEmail(), List.of(user.getRole()));

            // Carregar tema individual da conta do usuário no banco
            String theme = preferenciaRepository.findByIdUsuarioAndChave(user.getIdUsuario(), "theme")
                    .map(UsuarioPreferencia::getValor)
                    .orElse("light");

            // Auditoria de login com sucesso
            auditoriaService.registrarLog(
                    user.getEmail(),
                    5, // Acessos
                    "Login realizado com sucesso: " + user.getNome(),
                    "LOGIN",
                    "Usuario",
                    String.valueOf(user.getIdUsuario()),
                    "Sessão iniciada com sucesso para o usuário " + user.getEmail()
            );

            return AuthResponseDTO.builder()
                    .isValidLogin(true)
                    .token(token)
                    .username(user.getEmail())
                    .role(user.getRole())
                    .personName(user.getNome())
                    .document(user.getEmail())
                    .email(user.getEmail())
                    .phone(null)
                    .companyName(EMPRESA_UNICA)
                    .companyId(1)
                    .idUsuario(user.getIdUsuario())
                    .idFuncionario(user.getIdFuncionario())
                    .theme(theme)
                    .build();
        } catch (Exception e) {
            // Auditoria de tentativa malsucedida
            auditoriaService.registrarLog(
                    authRequestDTO.getUsername(),
                    5, // Acessos
                    "Tentativa de autenticação com falha: " + authRequestDTO.getUsername(),
                    "FAILED_LOGIN",
                    "Usuario",
                    authRequestDTO.getUsername(),
                    "Erro: " + e.getMessage()
            );
            throw e;
        }
    }

    public AuthResponseDTO getMe(String usernameOrEmail) {
        if (usernameOrEmail == null || usernameOrEmail.isBlank()) {
            throw new SoldMecException("Não autenticado", "UNAUTHORIZED", HttpStatus.UNAUTHORIZED, "Faça login para continuar.");
        }

        Usuario user = userRepository.findByUsernameOrEmail(usernameOrEmail.trim());
        if (user == null) {
            throw new SoldMecException("Usuário não encontrado", "USER_NOT_FOUND", HttpStatus.UNAUTHORIZED, "Sessão inválida.");
        }

        String theme = preferenciaRepository.findByIdUsuarioAndChave(user.getIdUsuario(), "theme")
                .map(UsuarioPreferencia::getValor)
                .orElse("light");

        return AuthResponseDTO.builder()
                .isValidLogin(true)
                .username(user.getEmail())
                .role(user.getRole())
                .personName(user.getNome())
                .document(user.getEmail())
                .email(user.getEmail())
                .phone(null)
                .companyName(EMPRESA_UNICA)
                .companyId(1)
                .idUsuario(user.getIdUsuario())
                .idFuncionario(user.getIdFuncionario())
                .theme(theme)
                .build();
    }

    public void logout(String usernameOrEmail) {
        if (usernameOrEmail != null && !usernameOrEmail.isBlank()) {
            auditoriaService.registrarLog(
                    usernameOrEmail,
                    5, // Acessos
                    "Logout realizado com sucesso: " + usernameOrEmail,
                    "LOGOUT",
                    "Usuario",
                    usernameOrEmail,
                    "Sessão encerrada pelo usuário."
            );
            log.info("Logout registrado para o usuário: {}", usernameOrEmail);
        }
    }

    @Transactional
    public AuthResponseDTO registerUser(RegisterRequestDTO dto) {
        log.info("Iniciando cadastro de funcionário/usuário para e-mail={}", dto.getEmail());

        if (userRepository.existsByUsernameOrEmail(dto.getEmail())) {
            throw new SoldMecException("E-mail já cadastrado", "EMAIL_ALREADY_EXISTS", HttpStatus.BAD_REQUEST, "Já existe um usuário cadastrado com este e-mail.");
        }

        Usuario usuario = Usuario.builder()
                .idEmpresa(1)
                .idFuncionario(null)
                .nome(dto.getName())
                .email(dto.getEmail())
                .senhaHash(passwordEncoder.encode(dto.getPassword()))
                .idPerfil(2)
                .ativo(true)
                .dataCadastro(LocalDateTime.now())
                .build();
        usuario = userRepository.save(usuario);

        // Preferência padrão: tema claro
        preferenciaRepository.save(UsuarioPreferencia.builder()
                .idUsuario(usuario.getIdUsuario())
                .chave("theme")
                .valor("light")
                .build());

        String token = jwtUtil.generateToken(usuario.getEmail(), List.of(usuario.getRole()));

        auditoriaService.registrarLog(
                usuario.getEmail(),
                5,
                "Cadastro de novo usuário: " + usuario.getNome(),
                "REGISTER",
                "Usuario",
                String.valueOf(usuario.getIdUsuario()),
                "Usuário registrado com e-mail " + usuario.getEmail()
        );

        return AuthResponseDTO.builder()
                .isValidLogin(true)
                .token(token)
                .username(usuario.getEmail())
                .role(usuario.getRole())
                .personName(usuario.getNome())
                .document(usuario.getEmail())
                .email(usuario.getEmail())
                .phone(dto.getPhone())
                .companyName(EMPRESA_UNICA)
                .companyId(1)
                .theme("light")
                .build();
    }

    @Transactional
    public void redefinirSenha(String identificador, String novaSenha, String operador) {
        if (identificador == null || identificador.isBlank()) {
            throw new SoldMecException("Identificador obrigatório", "INVALID_IDENTIFIER", HttpStatus.BAD_REQUEST, "Informe o e-mail ou identificador do usuário.");
        }
        if (novaSenha == null || novaSenha.trim().length() < 6) {
            throw new SoldMecException("Senha inválida", "WEAK_PASSWORD", HttpStatus.BAD_REQUEST, "A nova senha deve ter no mínimo 6 caracteres.");
        }

        Usuario user = userRepository.findByUsernameOrEmail(identificador.trim());
        if (user == null) {
            try {
                int id = Integer.parseInt(identificador.trim().replace("FUN-", "").replace("fun-", ""));
                user = userRepository.findById(id).orElse(null);
            } catch (Exception ignored) {}
        }
        if (user == null) {
            throw new SoldMecException("Usuário não encontrado", "USER_NOT_FOUND", HttpStatus.NOT_FOUND, "Usuário não encontrado: " + identificador);
        }

        user.setSenhaHash(passwordEncoder.encode(novaSenha.trim()));
        userRepository.save(user);

        auditoriaService.registrarLog(
                (operador != null && !operador.isBlank()) ? operador : "TI_ADMIN",
                5, // Acessos
                "Redefinição de senha de usuário: " + user.getEmail(),
                "PASSWORD_RESET",
                "Usuario",
                String.valueOf(user.getIdUsuario()),
                "Senha de acesso redefinida pela equipe de TI/Administração."
        );
        log.info("Senha do usuário {} redefinida com sucesso por {}", user.getEmail(), operador);
    }
}
