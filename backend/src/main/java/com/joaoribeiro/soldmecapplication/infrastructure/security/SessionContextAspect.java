package com.joaoribeiro.soldmecapplication.infrastructure.security;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class SessionContextAspect {

    private final JdbcTemplate jdbcTemplate;

    @Before("execution(* com.joaoribeiro.soldmecapplication.application.service..*.*(..)) " +
            "&& !execution(* com.joaoribeiro.soldmecapplication.application.service..*.listar*(..)) " +
            "&& !execution(* com.joaoribeiro.soldmecapplication.application.service..*.obter*(..)) " +
            "&& !execution(* com.joaoribeiro.soldmecapplication.application.service..*.buscar*(..)) " +
            "&& !execution(* com.joaoribeiro.soldmecapplication.application.service..*.consultar*(..)) " +
            "&& !execution(* com.joaoribeiro.soldmecapplication.application.service..*.calcular*(..)) " +
            "&& !execution(* com.joaoribeiro.soldmecapplication.application.service..*.resolver*(..)) " +
            "&& !execution(* com.joaoribeiro.soldmecapplication.application.service..*.possui*(..)) " +
            "&& !execution(* com.joaoribeiro.soldmecapplication.application.service..*.validar*(..))")
    public void setSessionContext() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getName() != null && !auth.getName().isBlank()) {
            try {
                jdbcTemplate.update("EXEC sp_set_session_context 'UserName', ?", auth.getName());
            } catch (Exception e) {
                log.trace("Não foi possível definir SESSION_CONTEXT UserName: {}", e.getMessage());
            }
        } else {
            // Se NÃO houver usuário autenticado no SecurityContext (threads de background, USB Serial, scheduler),
            // NUNCA deixar vazar o usuário anterior da conexão reaproveitada pelo pool do Hikari!
            try {
                jdbcTemplate.update("EXEC sp_set_session_context 'UserName', 'ESP32 (ESP32-PLANIT-01)'");
            } catch (Exception e) {
                log.trace("Não foi possível definir SESSION_CONTEXT padrão: {}", e.getMessage());
            }
        }
    }
}
