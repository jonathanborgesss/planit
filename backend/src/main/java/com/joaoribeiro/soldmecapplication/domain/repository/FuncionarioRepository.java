package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.funcionario.Funcionario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FuncionarioRepository extends JpaRepository<Funcionario, Integer> {
    List<Funcionario> findByAtivoTrue();
    Optional<Funcionario> findByCodigoMatricula(String codigoMatricula);
    Optional<Funcionario> findByEmailIgnoreCase(String email);
    boolean existsByCodigoMatricula(String codigoMatricula);
    boolean existsByEmailIgnoreCase(String email);
}
