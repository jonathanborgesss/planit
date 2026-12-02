package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.tarefa.StatusTarefa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StatusTarefaRepository extends JpaRepository<StatusTarefa, Integer> {
    Optional<StatusTarefa> findByNomeStatusIgnoreCase(String nomeStatus);
}
