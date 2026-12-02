package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.permissao.PerfilPermissao;
import com.joaoribeiro.soldmecapplication.domain.model.permissao.PerfilPermissaoId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PerfilPermissaoRepository extends JpaRepository<PerfilPermissao, PerfilPermissaoId> {
    List<PerfilPermissao> findByIdIdPerfil(Integer idPerfil);
}
