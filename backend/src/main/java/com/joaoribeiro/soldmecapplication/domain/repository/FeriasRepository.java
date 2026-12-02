package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.jornada.Ferias;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface FeriasRepository extends JpaRepository<Ferias, Integer> {

    List<Ferias> findByIdFuncionarioAndCanceladaFalse(Integer idFuncionario);

    @Query("SELECT f FROM Ferias f WHERE f.idFuncionario = :idFuncionario " +
            "AND f.cancelada = false " +
            "AND :data BETWEEN f.dataInicio AND f.dataFim")
    Optional<Ferias> findAtivasNaData(
            @Param("idFuncionario") Integer idFuncionario,
            @Param("data") LocalDate data
    );

    @Query("SELECT f FROM Ferias f WHERE f.idFuncionario = :idFuncionario " +
            "AND f.cancelada = false " +
            "AND f.dataInicio <= :fim AND f.dataFim >= :inicio")
    List<Ferias> findAtivasNoPeriodo(
            @Param("idFuncionario") Integer idFuncionario,
            @Param("inicio") LocalDate inicio,
            @Param("fim") LocalDate fim
    );
}
