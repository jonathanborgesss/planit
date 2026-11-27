package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.tarefa.HistoricoTarefa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HistoricoTarefaRepository extends JpaRepository<HistoricoTarefa, Integer> {
    List<HistoricoTarefa> findByIdTarefaOrderByRegistradoEmDesc(Integer idTarefa);
    List<HistoricoTarefa> findByIdTarefaOrderByRegistradoEmAsc(Integer idTarefa);
}
