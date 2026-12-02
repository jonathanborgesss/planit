package com.joaoribeiro.soldmecapplication.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@OpenAPIDefinition(
        info = @Info(
                title = "SoldMec API",
                version = "v0.0.1-SNAPSHOT",
                description = "Documentação da API da aplicação SoldMec desenvolvida por João Gabriel Ribeiro."
        )
)

@Configuration
public class SwaggerConfig {

        @Bean
        public OpenAPI customOpenAPI() {
                final String securityScheme = "BearerAuth";

                return new OpenAPI()
                        .addSecurityItem(new SecurityRequirement().addList(securityScheme))
                        .components(new Components()
                                .addSecuritySchemes(securityScheme,
                                        new SecurityScheme()
                                                .name(securityScheme)
                                                .type(SecurityScheme.Type.HTTP)
                                                .scheme("bearer")
                                                .bearerFormat("JWT")
                                                .in(SecurityScheme.In.HEADER)

                                )
                        );
        }
}
