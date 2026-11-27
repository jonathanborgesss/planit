package com.joaoribeiro.soldmecapplication.web.dto.funcionario;

import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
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
    private String password;
}
