package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.estoque.Fornecedor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FornecedorRepository extends JpaRepository<Fornecedor, Integer> {
    Optional<Fornecedor> findByCnpj(String cnpj);
}
