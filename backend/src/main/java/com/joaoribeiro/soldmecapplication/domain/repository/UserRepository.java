package com.joaoribeiro.soldmecapplication.domain.repository;

import com.joaoribeiro.soldmecapplication.domain.model.usuario.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<Usuario, Integer> {

    @Query("SELECT u FROM Usuario u WHERE u.nome = :username")
    Usuario findByUsername(@Param("username") String username);

    @Query("SELECT CASE WHEN COUNT(u) > 0 THEN true ELSE false END FROM Usuario u WHERE u.nome = :username")
    boolean existsByUsername(@Param("username") String username);

    @Query(value = "EXEC USER_FINDBYUSERNAMEOREMAIL :login", nativeQuery = true)
    Usuario findByUsernameOrEmail(@Param("login") String login);

    @Query(value = "EXEC USER_EXISTSBYUSERNAMEOREMAIL :login", nativeQuery = true)
    Integer checkExistsByUsernameOrEmail(@Param("login") String login);

    default boolean existsByUsernameOrEmail(String login) {
        Integer res = checkExistsByUsernameOrEmail(login);
        return res != null && res == 1;
    }

    Optional<Usuario> findByNome(String nome);
    Optional<Usuario> findByEmail(String email);
    Optional<Usuario> findByIdFuncionario(Integer idFuncionario);
}
