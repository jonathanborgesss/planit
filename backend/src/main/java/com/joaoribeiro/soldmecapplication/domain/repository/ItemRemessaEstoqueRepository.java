package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.estoque.ItemRemessaEstoque;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ItemRemessaEstoqueRepository extends JpaRepository<ItemRemessaEstoque, Integer> {
    List<ItemRemessaEstoque> findByIdRemessaEstoque(Integer idRemessaEstoque);
}
