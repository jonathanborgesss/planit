package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.tarefa.MotivoPausa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MotivoPausaRepository extends JpaRepository<MotivoPausa, Integer> {
    List<MotivoPausa> findByAtivoTrue();
    Optional<MotivoPausa> findByCodigoMotivo(String codigoMotivo);
}
