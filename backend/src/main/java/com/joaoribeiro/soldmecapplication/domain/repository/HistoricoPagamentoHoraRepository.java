package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.jornada.HistoricoPagamentoHora;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface HistoricoPagamentoHoraRepository extends JpaRepository<HistoricoPagamentoHora, Integer> {

    List<HistoricoPagamentoHora> findByIdFuncionarioOrderByDataInicioVigenciaDesc(Integer idFuncionario);

    @Query("SELECT h FROM HistoricoPagamentoHora h WHERE h.idFuncionario = :idFuncionario " +
            "AND h.dataInicioVigencia <= :data " +
            "AND (h.dataFimVigencia IS NULL OR h.dataFimVigencia >= :data) " +
            "ORDER BY h.dataInicioVigencia DESC")
    List<HistoricoPagamentoHora> findVigenteNaData(
            @Param("idFuncionario") Integer idFuncionario,
            @Param("data") LocalDate data
    );
}
