package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.cronograma.CompromissoParticipante;
import com.joaoribeiro.soldmecapplication.domain.model.cronograma.CompromissoParticipanteId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CompromissoParticipanteRepository extends JpaRepository<CompromissoParticipante, CompromissoParticipanteId> {
    List<CompromissoParticipante> findByIdIdCompromisso(Integer idCompromisso);
    void deleteByIdIdCompromisso(Integer idCompromisso);
}
