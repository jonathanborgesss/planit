package com.joaoribeiro.soldmecapplication.web.dto.auth;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@NotNull
public class AuthResponseDTO {
    private Boolean isValidLogin;
    private String token;
    private String username;
    private String role;
    private String personName;
    private String document;
    private String email;
    private String phone;
    private String companyName;
    private Integer companyId;
    private Integer idUsuario;
    private Integer idFuncionario;
    private String theme;
}
