package com.joaoribeiro.soldmecapplication.infrastructure.util;

import java.util.regex.Pattern;

/* Utilitario para higienizacao de dados sensiveis e segredos */
public final class SecretSanitizer {

    private static final Pattern SENSITIVE_JSON_PATTERN = Pattern.compile(
            "(?i)\"(senha|senhaHash|password|token|secret|authorization|cookie)\"\\s*:\\s*\"([^\"]*)\""
    );

    private static final Pattern SENSITIVE_KV_PATTERN = Pattern.compile(
            "(?i)(senha|senhaHash|password|token|secret|authorization|cookie)\\s*=\\s*([^,;\\s&]+)"
    );

    private SecretSanitizer() {
    }

    // Mascara campos sensiveis em payloads ou textos
    public static String sanitize(String input) {
        if (input == null || input.isBlank()) {
            return input;
        }

        // Sanitizar formato json
        String sanitized = SENSITIVE_JSON_PATTERN.matcher(input).replaceAll("\"$1\":\"***REDACTED***\"");

        // Sanitizar formato chave valor
        sanitized = SENSITIVE_KV_PATTERN.matcher(sanitized).replaceAll("$1=***REDACTED***");

        return sanitized;
    }
}
