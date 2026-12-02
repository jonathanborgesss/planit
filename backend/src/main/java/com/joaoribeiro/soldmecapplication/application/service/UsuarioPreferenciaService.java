package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.model.preferencia.PreferenciaUsuario;
import com.joaoribeiro.soldmecapplication.domain.repository.PreferenciaUsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/* Servico de gestao de preferencias de usuario e modo desenvolvedor */
@Service
@RequiredArgsConstructor
public class UsuarioPreferenciaService {

    private final PreferenciaUsuarioRepository preferenciaRepository;

    // Obtem preferencias do usuario criando registro padrao se necessario
    @Transactional
    public PreferenciaUsuario obterPreferencia(Integer idUsuario) {
        return preferenciaRepository.findByIdUsuario(idUsuario)
                .orElseGet(() -> {
                    // Criar registro padrao
                    PreferenciaUsuario nova = PreferenciaUsuario.builder()
                            .idUsuario(idUsuario)
                            .modoDesenvolvedor(false)
                            .tema("light")
                            .dataAtualizacao(LocalDateTime.now())
                            .build();
                    return preferenciaRepository.save(nova);
                });
    }

    // Altera o estado do modo de desenvolvedor para o usuario
    @Transactional
    public PreferenciaUsuario alternarModoDesenvolvedor(Integer idUsuario, boolean ativo) {
        PreferenciaUsuario pref = obterPreferencia(idUsuario);
        // Atualizar flag e data
        pref.setModoDesenvolvedor(ativo);
        pref.setDataAtualizacao(LocalDateTime.now());
        return preferenciaRepository.save(pref);
    }
}
