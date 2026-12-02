package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.jornada.HistoricoEstadoFuncionario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface HistoricoEstadoFuncionarioRepository extends JpaRepository<HistoricoEstadoFuncionario, Long> {
    List<HistoricoEstadoFuncionario> findByIdFuncionarioOrderByInstanteDesc(Integer idFuncionario);
    Optional<HistoricoEstadoFuncionario> findFirstByIdFuncionarioOrderByInstanteDesc(Integer idFuncionario);
}
