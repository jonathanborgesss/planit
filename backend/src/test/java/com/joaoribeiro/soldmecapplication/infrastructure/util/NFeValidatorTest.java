package com.joaoribeiro.soldmecapplication.infrastructure.util;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/* Testes unitarios de validacao de CNPJ e chave de acesso da NFe */
class NFeValidatorTest {

    // Valida CNPJs com digitos verificadores corretos e mascaras
    @Test
    @DisplayName("Deve validar CNPJ valido formatado e nao formatado")
    void deveValidarCnpjValido() {
        // CNPJ real de teste
        assertTrue(NFeValidator.isCnpjValido("11.222.333/0001-81"));
        // CNPJ sem mascara
        assertTrue(NFeValidator.isCnpjValido("11222333000181"));
    }

    // Rejeita CNPJs com digitos invalidos ou tamanhos incorretos
    @Test
    @DisplayName("Deve rejeitar CNPJ com digito invalido ou tamanho incorreto")
    void deveRejeitarCnpjInvalido() {
        // Digito incorreto
        assertFalse(NFeValidator.isCnpjValido("11.222.333/0001-82"));
        // Digitos repetidos
        assertFalse(NFeValidator.isCnpjValido("11111111111111"));
        // Tamanho insuficiente
        assertFalse(NFeValidator.isCnpjValido("123456"));
        // Nulo
        assertFalse(NFeValidator.isCnpjValido(null));
    }

    // Valida chave de acesso NFe de 44 digitos com modulo 11 correto
    @Test
    @DisplayName("Deve validar chave NFe com 44 digitos e DV correto")
    void deveValidarChaveNFeValida() {
        // Chave NFe valida
        String chave = "35230911222333000181550010000010011000000010";
        assertTrue(NFeValidator.isChaveNFeValida(chave));
    }

    // Rejeita chave de acesso NFe com DV incorreto ou tamanho invalido
    @Test
    @DisplayName("Deve rejeitar chave NFe com DV incorreto ou tamanho invalido")
    void deveRejeitarChaveNFeInvalida() {
        // DV incorreto
        String chaveInvalida = "35230911222333000181550010000010011000000019";
        assertFalse(NFeValidator.isChaveNFeValida(chaveInvalida));
        // Tamanho incorreto
        assertFalse(NFeValidator.isChaveNFeValida("35230911222333000181"));
        // Nulo
        assertFalse(NFeValidator.isChaveNFeValida(null));
    }
}
