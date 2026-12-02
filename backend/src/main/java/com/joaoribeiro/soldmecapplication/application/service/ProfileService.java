package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import com.joaoribeiro.soldmecapplication.domain.model.funcionario.Funcionario;
import com.joaoribeiro.soldmecapplication.domain.model.preferencia.UsuarioPreferencia;
import com.joaoribeiro.soldmecapplication.domain.model.usuario.Usuario;
import com.joaoribeiro.soldmecapplication.domain.repository.FuncionarioRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.UserRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.UsuarioPreferenciaRepository;
import com.joaoribeiro.soldmecapplication.web.dto.profile.ProfileDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProfileService {

    private final UserRepository userRepository;
    private final UsuarioPreferenciaRepository preferenciaRepository;
    private final FuncionarioRepository funcionarioRepository;

    public static final String EMPRESA_UNICA = "SoldMec LTDA";

    @Transactional(readOnly = true)
    public ProfileDTO getProfile(String usernameOrEmail) {
        log.info("Buscando perfil em dbo.Usuario para: {}", usernameOrEmail);

        Usuario user = null;
        if (usernameOrEmail != null && !usernameOrEmail.isBlank()) {
            user = userRepository.findByUsernameOrEmail(usernameOrEmail.trim());
        }

        if (user == null) {
            throw new SoldMecException(
                    "Usuário não autenticado",
                    "UNAUTHORIZED",
                    HttpStatus.UNAUTHORIZED,
                    "Sessão expirada ou usuário não encontrado. Por favor, realize o login novamente."
            );
        }

        String phone = "";
        if (user.getIdFuncionario() != null) {
            Funcionario f = funcionarioRepository.findById(user.getIdFuncionario()).orElse(null);
            if (f != null && f.getTelefone() != null) {
                phone = f.getTelefone();
            }
        }

        Map<String, String> prefsMap = new HashMap<>();
        String theme = "light";
        List<UsuarioPreferencia> prefs = preferenciaRepository.findByIdUsuario(user.getIdUsuario());
        for (UsuarioPreferencia p : prefs) {
            prefsMap.put(p.getChave(), p.getValor());
            if ("theme".equalsIgnoreCase(p.getChave())) {
                theme = p.getValor();
            }
        }

        return ProfileDTO.builder()
                .name(user.getNome())
                .email(user.getEmail())
                .phone(phone)
                .companyName(EMPRESA_UNICA)
                .companyId(1)
                .role(user.getRole())
                .theme(theme)
                .preferences(prefsMap)
                .build();
    }

    @Transactional
    public ProfileDTO updateProfile(String usernameOrEmail, ProfileDTO dto) {
        log.info("Atualizando perfil em dbo.Usuario para {}: {}", usernameOrEmail, dto);

        Usuario user = null;
        if (usernameOrEmail != null && !usernameOrEmail.isBlank()) {
            user = userRepository.findByUsernameOrEmail(usernameOrEmail.trim());
        }
        if (user == null && dto.getEmail() != null) {
            user = userRepository.findByUsernameOrEmail(dto.getEmail().trim());
        }

        if (user == null) {
            throw new SoldMecException(
                    "Usuário não autenticado",
                    "UNAUTHORIZED",
                    HttpStatus.UNAUTHORIZED,
                    "Sessão inválida. Não foi possível identificar o usuário para atualização."
            );
        }

        if (dto.getName() != null && !dto.getName().isBlank()) {
            user.setNome(dto.getName().trim());
        }
        if (dto.getEmail() != null && !dto.getEmail().isBlank()) {
            user.setEmail(dto.getEmail().trim());
        }
        userRepository.save(user);

        // Atualizar preferências por usuário no banco de dados
        if (dto.getTheme() != null && !dto.getTheme().isBlank()) {
            String themeVal = dto.getTheme().trim().toLowerCase();
            if (!"dark".equals(themeVal) && !"light".equals(themeVal)) {
                themeVal = "light";
            }
            UsuarioPreferencia pref = preferenciaRepository
                    .findByIdUsuarioAndChave(user.getIdUsuario(), "theme")
                    .orElse(UsuarioPreferencia.builder()
                            .idUsuario(user.getIdUsuario())
                            .chave("theme")
                            .build());
            pref.setValor(themeVal);
            preferenciaRepository.save(pref);
        }

        if (dto.getPreferences() != null) {
            for (Map.Entry<String, String> entry : dto.getPreferences().entrySet()) {
                if (entry.getKey() != null && entry.getValue() != null) {
                    UsuarioPreferencia pref = preferenciaRepository
                            .findByIdUsuarioAndChave(user.getIdUsuario(), entry.getKey())
                            .orElse(UsuarioPreferencia.builder()
                                    .idUsuario(user.getIdUsuario())
                                    .chave(entry.getKey())
                                    .build());
                    pref.setValor(entry.getValue());
                    preferenciaRepository.save(pref);
                }
            }
        }

        return getProfile(user.getEmail());
    }
}
