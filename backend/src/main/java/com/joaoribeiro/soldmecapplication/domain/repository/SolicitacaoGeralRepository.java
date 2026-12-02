package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.solicitacao.SolicitacaoGeral;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SolicitacaoGeralRepository extends JpaRepository<SolicitacaoGeral, Integer> {
    List<SolicitacaoGeral> findByIdSolicitanteOrderByDataCriacaoDesc(Integer idSolicitante);
    List<SolicitacaoGeral> findAllByOrderByDataCriacaoDesc();
}
