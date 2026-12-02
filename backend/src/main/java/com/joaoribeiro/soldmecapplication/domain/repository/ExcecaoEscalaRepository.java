package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.jornada.ExcecaoEscala;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface ExcecaoEscalaRepository extends JpaRepository<ExcecaoEscala, Integer> {
    List<ExcecaoEscala> findByIdFuncionarioAndAtivaTrue(Integer idFuncionario);
    Optional<ExcecaoEscala> findByIdFuncionarioAndDataExcecaoAndAtivaTrue(Integer idFuncionario, LocalDate dataExcecao);
    List<ExcecaoEscala> findByIdFuncionarioAndDataExcecaoBetweenAndAtivaTrue(Integer idFuncionario, LocalDate inicio, LocalDate fim);
}
