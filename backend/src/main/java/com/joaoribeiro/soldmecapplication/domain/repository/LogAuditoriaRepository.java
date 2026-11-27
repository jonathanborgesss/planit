package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.auditoria.LogAuditoria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

@Repository
public interface LogAuditoriaRepository extends JpaRepository<LogAuditoria, Long> {

    @Query("SELECT l FROM LogAuditoria l WHERE " +
           "(:ator IS NULL OR LOWER(l.atorIdentificador) LIKE LOWER(CONCAT('%', :ator, '%'))) AND " +
           "(:tipoOperacao IS NULL OR l.tipoOperacao = :tipoOperacao) AND " +
           "(:entidade IS NULL OR l.entidade = :entidade) AND " +
           "(:dataInicio IS NULL OR l.registradoEm >= :dataInicio) AND " +
           "(:dataFim IS NULL OR l.registradoEm <= :dataFim) " +
           "ORDER BY l.registradoEm DESC")
    Page<LogAuditoria> findWithFilters(
            @Param("ator") String ator,
            @Param("tipoOperacao") String tipoOperacao,
            @Param("entidade") String entidade,
            @Param("dataInicio") LocalDateTime dataInicio,
            @Param("dataFim") LocalDateTime dataFim,
            Pageable pageable
    );
}
