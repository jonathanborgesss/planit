package com.joaoribeiro.soldmecapplication.web.dto.funcionario;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;

import java.util.Map;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class FuncionarioDTO {
    private Integer idFuncionario;
    private String id; // FUN-001
    private String name;
    private String job; // Cargo
    private String department; // Setor
    private Integer idCargo;
    private Integer idDepartamento;
    private String email;
    private String phone;
    private String color;
    private String photo;
    private Boolean active;
    private String createdAt;
    private Double hourlyRate;
    private Integer permissionsVersion;
    private Map<String, Boolean> permissions;
    private String deactivatedAt;
    private String deactivatedBy;
    private String password;
}
