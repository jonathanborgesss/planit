package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.preferencia.UsuarioPreferencia;
import com.joaoribeiro.soldmecapplication.domain.model.preferencia.UsuarioPreferenciaId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UsuarioPreferenciaRepository extends JpaRepository<UsuarioPreferencia, UsuarioPreferenciaId> {
    List<UsuarioPreferencia> findByIdUsuario(Integer idUsuario);
    Optional<UsuarioPreferencia> findByIdUsuarioAndChave(Integer idUsuario, String chave);
}
