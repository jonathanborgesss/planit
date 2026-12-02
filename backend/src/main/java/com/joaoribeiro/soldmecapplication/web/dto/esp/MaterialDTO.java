package com.joaoribeiro.soldmecapplication.web.dto.esp;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MaterialDTO {

    @NotBlank(message = "O material a ser enviado é necessário.")
    private String material;

    @NotNull(message = "A quantidade é obrigatória.")
    private Integer quantidade;
}
