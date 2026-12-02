package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.tarefa.Tarefa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface TarefaRepository extends JpaRepository<Tarefa, Integer> {
    Optional<Tarefa> findByCodigoTarefa(String codigoTarefa);

    List<Tarefa> findByIdFuncionario(Integer idFuncionario);

    List<Tarefa> findByIdStatus(Integer idStatus);

    List<Tarefa> findByDataProgramada(LocalDate dataProgramada);

    @Query(value = "EXEC dbo.sp_ListarTarefasParaESP32", nativeQuery = true)
    List<Tarefa> findPendingTasksForTransmission();

    @Query("SELECT COUNT(t) FROM Tarefa t WHERE t.idStatus NOT IN (8, 9, 10)")
    long countPendingTasks();

    @Query("SELECT COUNT(t) FROM Tarefa t WHERE t.idStatus IN (8)")
    long countProcessedTasks();
}
