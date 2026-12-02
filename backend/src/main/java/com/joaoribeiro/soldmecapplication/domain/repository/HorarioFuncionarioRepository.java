package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.jornada.HorarioFuncionario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface HorarioFuncionarioRepository extends JpaRepository<HorarioFuncionario, Integer> {

    List<HorarioFuncionario> findByIdFuncionario(Integer idFuncionario);

    @Query("SELECT hf FROM HorarioFuncionario hf " +
            "WHERE hf.idFuncionario = :idFuncionario " +
            "AND hf.diaSemana = :diaSemana " +
            "AND hf.dataInicioVigencia <= :data " +
            "AND (hf.dataFimVigencia IS NULL OR hf.dataFimVigencia >= :data) " +
            "ORDER BY hf.dataInicioVigencia DESC")
    List<HorarioFuncionario> findVigenteNaData(
            @Param("idFuncionario") Integer idFuncionario,
            @Param("diaSemana") Integer diaSemana,
            @Param("data") LocalDate data
    );
}
