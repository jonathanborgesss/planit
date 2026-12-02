package com.joaoribeiro.soldmecapplication.domain.model.estoque;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "RemessaEstoque", schema = "dbo")
public class RemessaEstoque {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idRemessaEstoque")
    private Integer idRemessaEstoque;

    @Column(name = "idFornecedor", nullable = false)
    private Integer idFornecedor;

    @Column(name = "cnpjInformado", nullable = false, length = 14)
    private String cnpjInformado;

    @Column(name = "nomeFornecedorInformado", nullable = false, length = 200)
    private String nomeFornecedorInformado;

    @Column(name = "numeroNota", nullable = false, length = 50)
    private String numeroNota;

    @Column(name = "serieNota", nullable = false, length = 20)
    private String serieNota;

    @Column(name = "chaveAcesso", nullable = false, length = 44, unique = true)
    private String chaveAcesso;

    @Column(name = "dataEntrada", nullable = false)
    private LocalDateTime dataEntrada;

    @Column(name = "autor", nullable = false, length = 100)
    private String autor;

    @Column(name = "idAutor")
    private Integer idAutor;

    @Column(name = "dataEstorno")
    private LocalDateTime dataEstorno;

    @Column(name = "motivoEstorno", length = 500)
    private String motivoEstorno;

    @Column(name = "estornadoPor", length = 100)
    private String estornadoPor;
}
