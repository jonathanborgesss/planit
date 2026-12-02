package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.UsuarioPreferenciaService;
import com.joaoribeiro.soldmecapplication.domain.model.preferencia.PreferenciaUsuario;
import com.joaoribeiro.soldmecapplication.domain.model.usuario.Usuario;
import com.joaoribeiro.soldmecapplication.infrastructure.security.AuthenticatedUserProvider;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/* Controller de preferencias de usuario e modo desenvolvedor */
@RestController
@RequestMapping("/usuarios/preferencias")
@RequiredArgsConstructor
public class UsuarioPreferenciaController {

    private final UsuarioPreferenciaService preferenciaService;
    private final AuthenticatedUserProvider authProvider;

    // Retorna as preferencias do usuario autenticado
    @GetMapping
    public ResponseEntity<PreferenciaUsuario> obterPreferencias() {
        Usuario user = authProvider.getUsuarioAutenticado()
                .orElseThrow(() -> new IllegalArgumentException("Usuario nao autenticado"));
        // Buscar preferencias do usuario
        return ResponseEntity.ok(preferenciaService.obterPreferencia(user.getIdUsuario()));
    }

    // Altera o modo de desenvolvedor para o usuario autenticado
    @PutMapping("/modo-desenvolvedor")
    public ResponseEntity<PreferenciaUsuario> alternarModoDesenvolvedor(
            @RequestBody ModoDesenvolvedorDTO dto
    ) {
        Usuario user = authProvider.getUsuarioAutenticado()
                .orElseThrow(() -> new IllegalArgumentException("Usuario nao autenticado"));
        // Atualizar estado do modo
        PreferenciaUsuario atualizada = preferenciaService.alternarModoDesenvolvedor(
                user.getIdUsuario(),
                dto != null && Boolean.TRUE.equals(dto.getAtivo())
        );
        return ResponseEntity.ok(atualizada);
    }

    @Getter
    @Setter
    public static class ModoDesenvolvedorDTO {
        private Boolean ativo;
    }
}
