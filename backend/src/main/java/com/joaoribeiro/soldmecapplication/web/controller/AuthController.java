package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.AuthApplicationService;
import com.joaoribeiro.soldmecapplication.web.dto.auth.AuthRequestDTO;
import com.joaoribeiro.soldmecapplication.web.dto.auth.AuthResponseDTO;
import com.joaoribeiro.soldmecapplication.web.dto.auth.RegisterRequestDTO;
import com.joaoribeiro.soldmecapplication.web.exception.ErrorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/auth")
@Tag(name = "Autenticação", description = "Endpoints para login, logout, validação de sessão e cadastro")
public class AuthController {

    private final AuthApplicationService authApplicationService;

    @Operation(summary = "Autenticação de usuário", description = "Valida credenciais e inicia sessão com token JWT")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Usuário autenticado com sucesso", content = @Content(
                    mediaType = "application/json",
                    schema = @Schema(implementation = AuthResponseDTO.class)
            )),
            @ApiResponse(responseCode = "400", description = "Dados inválidos", content = @Content(
                    mediaType = "application/json",
                    schema = @Schema(implementation = ErrorResponse.class)
            )),
            @ApiResponse(responseCode = "401", description = "Senha ou usuário incorretos", content = @Content(
                    mediaType = "application/json",
                    schema = @Schema(implementation = ErrorResponse.class)
            ))
    })
    @PostMapping("/authenticate")
    public ResponseEntity<AuthResponseDTO> authenticateUser(@Valid @RequestBody AuthRequestDTO authRequestDTO) {
        AuthResponseDTO response = authApplicationService.authenticateUser(authRequestDTO);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Verificar dados do usuário autenticado (sessão)", description = "Retorna os dados da conta logada e suas preferências")
    @GetMapping("/me")
    public ResponseEntity<AuthResponseDTO> getMe(Authentication authentication) {
        String username = (authentication != null) ? authentication.getName() : null;
        return ResponseEntity.ok(authApplicationService.getMe(username));
    }

    @Operation(summary = "Logout do usuário", description = "Encerra a sessão e registra a saída na auditoria")
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(Authentication authentication) {
        String username = (authentication != null) ? authentication.getName() : null;
        authApplicationService.logout(username);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "Cadastro de novo usuário / empresa", description = "Recebe informações para cadastro de usuário")
    @PostMapping("/register")
    public ResponseEntity<AuthResponseDTO> registerUser(@Valid @RequestBody RegisterRequestDTO registerRequestDTO) {
        AuthResponseDTO response = authApplicationService.registerUser(registerRequestDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @Operation(summary = "Redefinir senha de usuário (Manutenção de TI / Gestão)", description = "Permite ao Administrador de TI ou Gestor alterar a senha de qualquer funcionário ou gestor")
    @PostMapping("/reset-password")
    public ResponseEntity<Void> resetPassword(@RequestBody java.util.Map<String, String> body, Authentication authentication) {
        String identifier = body.get("identifier");
        if (identifier == null) identifier = body.get("email");
        String newPassword = body.get("newPassword");
        if (newPassword == null) newPassword = body.get("password");
        String operator = (authentication != null) ? authentication.getName() : "TI_ADMIN";
        authApplicationService.redefinirSenha(identifier, newPassword, operator);
        return ResponseEntity.ok().build();
    }
}
