package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.dispositivo.VinculoDispositivo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface VinculoDispositivoRepository extends JpaRepository<VinculoDispositivo, Integer> {
    Optional<VinculoDispositivo> findByIdDispositivoAndAtivoTrueAndDataFimIsNull(Integer idDispositivo);
    List<VinculoDispositivo> findByIdFuncionarioAndAtivoTrueAndDataFimIsNull(Integer idFuncionario);
    List<VinculoDispositivo> findByIdDispositivoOrderByDataInicioDesc(Integer idDispositivo);
}
