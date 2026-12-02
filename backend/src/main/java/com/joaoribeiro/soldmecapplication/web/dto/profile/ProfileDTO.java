package com.joaoribeiro.soldmecapplication.web.dto.profile;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProfileDTO {
    private String name;
    private String email;
    private String phone;
    private String companyName;
    private Integer companyId;
    private String role;
    private String theme;
    private Map<String, String> preferences;
}
