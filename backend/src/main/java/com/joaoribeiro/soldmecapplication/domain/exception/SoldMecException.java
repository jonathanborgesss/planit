package com.joaoribeiro.soldmecapplication.domain.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class SoldMecException extends RuntimeException {

    private final String code;
    private final HttpStatus status;
    private final String error;

    public SoldMecException(String error, String code, HttpStatus status, String message) {
        super(message);
        this.code = code;
        this.status = status;
        this.error = error;
    }
}
