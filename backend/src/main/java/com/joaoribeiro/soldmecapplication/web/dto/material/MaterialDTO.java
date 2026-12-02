package com.joaoribeiro.soldmecapplication.web.dto.material;

import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MaterialDTO {
    private Integer idMaterial;
    private String id; // MAT-001
    private String code;
    private String name;
    private String unit;
    private Integer stock;
    private Integer minimum;
    private String location;
}
