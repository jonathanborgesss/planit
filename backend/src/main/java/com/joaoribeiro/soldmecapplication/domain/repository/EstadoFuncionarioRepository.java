package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.jornada.EstadoFuncionario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EstadoFuncionarioRepository extends JpaRepository<EstadoFuncionario, Integer> {
    Optional<EstadoFuncionario> findByCodigoEstado(String codigoEstado);
}
