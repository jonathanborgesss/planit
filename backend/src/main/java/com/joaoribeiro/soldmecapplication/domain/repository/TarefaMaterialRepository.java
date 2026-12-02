package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.tarefa.TarefaMaterial;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TarefaMaterialRepository extends JpaRepository<TarefaMaterial, Integer> {
    List<TarefaMaterial> findByIdTarefa(Integer idTarefa);
    void deleteByIdTarefa(Integer idTarefa);
}
