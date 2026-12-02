package com.joaoribeiro.soldmecapplication.web.exception;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import feign.FeignException;
import jakarta.persistence.EntityNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.NoSuchElementException;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandle {

    // Trata excecoes de negocio do SoldMec
    @ExceptionHandler(SoldMecException.class)
    public ResponseEntity<ErrorResponse> handleSoldMecException(SoldMecException ex) {
        log.error("SoldMecException - {}: {}", ex.getCode(), ex.getMessage(), ex);
        ErrorResponse response = ErrorResponse.builder()
                .error(ex.getError())
                .code(ex.getCode())
                .status(ex.getStatus().value())
                .message(ex.getMessage())
                .build();
        return ResponseEntity.status(ex.getStatus()).body(response);
    }

    // Trata acesso negado retornando forbidden
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDeniedException(AccessDeniedException ex) {
        log.warn("Acesso negado: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(ErrorResponse.builder()
                        .error("Acesso negado")
                        .code("ACCESS_DENIED")
                        .status(HttpStatus.FORBIDDEN.value())
                        .message(ex.getMessage())
                        .build());
    }

    // Trata parametros ausentes na requisicao
    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ErrorResponse> handleMissingParameterException(MissingServletRequestParameterException ex) {
        log.warn("Parametro ausente: {}", ex.getParameterName());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ErrorResponse.builder()
                        .error("Parâmetro obrigatório ausente")
                        .code("MISSING_PARAMETER")
                        .status(HttpStatus.BAD_REQUEST.value())
                        .message("O parâmetro " + ex.getParameterName() + " é obrigatório.")
                        .build());
    }

    // Trata argumentos invalidos na requisicao
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgumentException(IllegalArgumentException ex) {
        log.warn("Argumento invalido: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ErrorResponse.builder()
                        .error("Argumento inválido")
                        .code("INVALID_ARGUMENT")
                        .status(HttpStatus.BAD_REQUEST.value())
                        .message(ex.getMessage())
                        .build());
    }

    // Trata recursos inexistentes
    @ExceptionHandler({EntityNotFoundException.class, NoSuchElementException.class})
    public ResponseEntity<ErrorResponse> handleNotFoundException(Exception ex) {
        log.warn("Recurso nao encontrado: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(ErrorResponse.builder()
                        .error("Recurso não encontrado")
                        .code("NOT_FOUND")
                        .status(HttpStatus.NOT_FOUND.value())
                        .message(ex.getMessage())
                        .build());
    }

    // Trata falhas de integracao externa
    @ExceptionHandler(FeignException.class)
    public ResponseEntity<ErrorResponse> handleFeignException(FeignException ex) {
        HttpStatus status = HttpStatus.resolve(ex.status());
        if (status == null) {
            status = HttpStatus.INTERNAL_SERVER_ERROR;
        }

        String responseBody = ex.contentUTF8();

        log.error("FeignException - status {}: {}", status, responseBody, ex);

        return ResponseEntity.status(status)
                .body(ErrorResponse.builder()
                        .error("Erro de integração")
                        .code("INTEGRATION_ERROR")
                        .status(status.value())
                        .message(responseBody != null && !responseBody.isBlank() ? responseBody : "Erro desconhecido ao integrar com serviço externo")
                        .build());
    }

    // Trata erros genericos nao mapeados
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGenericException(Exception ex) {
        log.error("Exception não tratada: {}", ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ErrorResponse.builder()
                        .error("Erro interno no servidor")
                        .code("UNEXPECTED_ERROR")
                        .status(HttpStatus.INTERNAL_SERVER_ERROR.value())
                        .message(ex.getMessage())
                        .build()
                );
    }
}
