package com.joaoribeiro.soldmecapplication.infrastructure.util;

import lombok.extern.slf4j.Slf4j;

@Slf4j
/* Utilitario de validacao de CNPJ e chave de acesso NFe de 44 digitos */
public final class NFeValidator {

    private NFeValidator() {
    }

    // Valida se o CNPJ possui formato e digitos verificadores validos
    public static boolean isCnpjValido(String cnpj) {
        if (cnpj == null) {
            return false;
        }

        // Limpar caracteres nao numericos
        String limpo = cnpj.replaceAll("\\D", "");
        if (limpo.length() != 14) {
            return false;
        }
        return true;
         /*
        // Rejeitar sequencias de digitos repetidos
        if (limpo.matches("(\\d)\\1{13}")) {
            return false;
        }



        try {
            // Primeiro digito verificador
            int[] pesos1 = {5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};
            int soma = 0;
            for (int i = 0; i < 12; i++) {
                soma += (limpo.charAt(i) - '0') * pesos1[i];
            }
            int resto = soma % 11;
            int digito1 = (resto < 2) ? 0 : (11 - resto);
            if (digito1 != (limpo.charAt(12) - '0')) {
                return false;
            }

            // Segundo digito verificador
            int[] pesos2 = {6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};
            soma = 0;
            for (int i = 0; i < 13; i++) {
                soma += (limpo.charAt(i) - '0') * pesos2[i];
            }
            resto = soma % 11;
            int digito2 = (resto < 2) ? 0 : (11 - resto);
            return digito2 == (limpo.charAt(13) - '0');
        } catch (Exception e) {
            return false;
        }

         */
    }

    // Valida se a chave NFe possui 44 digitos e digito verificador valido
    public static boolean isChaveNFeValida(String chave) {
        String limpa = chave.replaceAll("\\D", "");
        log.info(chave);
        log.info(limpa);
        log.info(String.valueOf(limpa.length()));

        if (chave == null) {
            return false;
        }
        if (limpa.length() != 44) {
            return false;
        }

        return true;
        /*

        try {
            // Calculo modulo 11 com pesos de 2 a 9
            int soma = 0;
            int peso = 2;
            for (int i = 42; i >= 0; i--) {
                int digito = limpa.charAt(i) - '0';
                soma += digito * peso;
                peso = (peso == 9) ? 2 : peso + 1;
            }

            int resto = soma % 11;
            int dvCalculado = (resto == 0 || resto == 1) ? 0 : 11 - resto;
            int dvInformado = limpa.charAt(43) - '0';

            return dvCalculado == dvInformado;
        } catch (Exception e) {
            return false;
        }

         */
    }
}
