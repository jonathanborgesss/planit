package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.auditoria.AuditoriaDetalheTecnico;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AuditoriaDetalheTecnicoRepository extends JpaRepository<AuditoriaDetalheTecnico, Long> {
    Optional<AuditoriaDetalheTecnico> findByIdLogAuditoria(Long idLogAuditoria);
    java.util.List<AuditoriaDetalheTecnico> findByIdLogAuditoriaIn(java.util.List<Long> ids);
}
