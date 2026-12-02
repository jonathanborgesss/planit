package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.tarefa.TarefaPausa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TarefaPausaRepository extends JpaRepository<TarefaPausa, Integer> {
    List<TarefaPausa> findByIdTarefaOrderByPausadaEmDesc(Integer idTarefa);
    Optional<TarefaPausa> findByIdTarefaAndRetomadaEmIsNull(Integer idTarefa);
}
