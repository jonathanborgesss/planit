package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.jornada.HoraExtra;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface HoraExtraRepository extends JpaRepository<HoraExtra, Integer> {
    List<HoraExtra> findByIdFuncionario(Integer idFuncionario);
    List<HoraExtra> findByIdFuncionarioAndDataExtraBetween(Integer idFuncionario, LocalDate inicio, LocalDate fim);
}
