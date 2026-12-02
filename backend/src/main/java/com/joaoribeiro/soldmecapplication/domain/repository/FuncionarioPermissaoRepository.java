package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.permissao.FuncionarioPermissao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FuncionarioPermissaoRepository extends JpaRepository<FuncionarioPermissao, Integer> {
    List<FuncionarioPermissao> findByIdFuncionario(Integer idFuncionario);
    Optional<FuncionarioPermissao> findByIdFuncionarioAndIdPermissao(Integer idFuncionario, Integer idPermissao);
    void deleteByIdFuncionario(Integer idFuncionario);
}
