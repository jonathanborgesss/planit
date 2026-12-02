package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.jornada.Feriado;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface FeriadoRepository extends JpaRepository<Feriado, Integer> {
    Optional<Feriado> findByDataFeriadoAndAtivoTrue(LocalDate dataFeriado);
    List<Feriado> findByDataFeriadoBetweenAndAtivoTrue(LocalDate inicio, LocalDate fim);
    List<Feriado> findByAtivoTrue();
}
