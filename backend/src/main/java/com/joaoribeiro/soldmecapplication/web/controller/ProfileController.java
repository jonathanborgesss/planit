package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.ProfileService;
import com.joaoribeiro.soldmecapplication.web.dto.profile.ProfileDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/profile")
@Tag(name = "Perfil & Preferências", description = "Endpoints para gerenciamento do perfil e preferências do dono da empresa")
public class ProfileController {

    private final ProfileService profileService;

    @Operation(
            summary = "Obter perfil do dono / administrador",
            description = "Retorna dados do perfil, empresa e preferências armazenadas no SQL Server"
    )
    @GetMapping
    public ResponseEntity<ProfileDTO> getProfile(Authentication authentication) {
        String username = (authentication != null) ? authentication.getName() : null;
        return ResponseEntity.ok(profileService.getProfile(username));
    }

    @Operation(
            summary = "Atualizar perfil e preferências",
            description = "Atualiza nome, e-mail, telefone, empresa e preferências diretamente no SQL Server"
    )
    @PutMapping
    public ResponseEntity<ProfileDTO> updateProfile(
            @RequestBody ProfileDTO dto,
            Authentication authentication
    ) {
        String username = (authentication != null) ? authentication.getName() : null;
        return ResponseEntity.ok(profileService.updateProfile(username, dto));
    }
}
