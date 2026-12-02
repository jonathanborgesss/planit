package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.estoque.MovimentacaoEstoque;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MovimentacaoEstoqueRepository extends JpaRepository<MovimentacaoEstoque, Long> {

    List<MovimentacaoEstoque> findByIdMaterialOrderByDataHoraDesc(Integer idMaterial);

    @Query("SELECT m FROM MovimentacaoEstoque m " +
            "WHERE (:idMaterial IS NULL OR m.idMaterial = :idMaterial) " +
            "AND (:tipo IS NULL OR m.tipo = :tipo) " +
            "ORDER BY m.dataHora DESC")
    Page<MovimentacaoEstoque> findComFiltros(
            @Param("idMaterial") Integer idMaterial,
            @Param("tipo") String tipo,
            Pageable pageable
    );
}
