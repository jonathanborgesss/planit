package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.cronograma.Compromisso;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface CompromissoRepository extends JpaRepository<Compromisso, Integer> {

    List<Compromisso> findByCanceladoFalseOrderByInicioAsc();

    @Query("SELECT c FROM Compromisso c " +
            "WHERE c.cancelado = false " +
            "AND c.inicio <= :fim AND c.fim >= :inicio " +
            "ORDER BY c.inicio ASC")
    List<Compromisso> findNoPeriodo(
            @Param("inicio") LocalDateTime inicio,
            @Param("fim") LocalDateTime fim
    );

    @Query("SELECT c FROM Compromisso c JOIN CompromissoParticipante cp ON c.idCompromisso = cp.id.idCompromisso " +
            "WHERE c.cancelado = false " +
            "AND cp.id.idFuncionario = :idFuncionario " +
            "AND c.inicio <= :fim AND c.fim >= :inicio " +
            "ORDER BY c.inicio ASC")
    List<Compromisso> findPorFuncionarioNoPeriodo(
            @Param("idFuncionario") Integer idFuncionario,
            @Param("inicio") LocalDateTime inicio,
            @Param("fim") LocalDateTime fim
    );
}
