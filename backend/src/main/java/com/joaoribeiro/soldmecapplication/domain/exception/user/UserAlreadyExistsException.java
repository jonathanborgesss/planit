package com.joaoribeiro.soldmecapplication.domain.exception.user;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import org.springframework.http.HttpStatus;

public class UserAlreadyExistsException extends SoldMecException {
    public UserAlreadyExistsException(String username) {
        super(
                "Usuário já existente",
                "USER_ALREADY_EXISTS",
                HttpStatus.BAD_REQUEST,
                "já existe um cadastro com o nome de usuário informado '" + username + "'"
        );
    }
}
