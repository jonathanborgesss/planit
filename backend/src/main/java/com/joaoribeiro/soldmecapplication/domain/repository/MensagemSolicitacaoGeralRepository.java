package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.solicitacao.MensagemSolicitacaoGeral;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MensagemSolicitacaoGeralRepository extends JpaRepository<MensagemSolicitacaoGeral, Integer> {
    List<MensagemSolicitacaoGeral> findByIdSolicitacaoGeralOrderByDataEnvioAsc(Integer idSolicitacaoGeral);
}
