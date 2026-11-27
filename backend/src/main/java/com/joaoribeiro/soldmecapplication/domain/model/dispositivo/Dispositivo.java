package com.joaoribeiro.soldmecapplication.domain.model.dispositivo;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "Dispositivo", schema = "dbo")
public class Dispositivo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "idDispositivo")
    private Integer idDispositivo;

    @Column(name = "idEmpresa", nullable = false)
    private Integer idEmpresa;

    @Column(name = "codigoDispositivo", nullable = false, length = 100)
    private String codigoDispositivo;

    @Column(name = "nomeDispositivo", length = 100)
    private String nomeDispositivo;

    @Column(name = "enderecoMac", length = 40)
    private String enderecoMac;

    @Column(name = "idFuncionarioVinculado")
    private Integer idFuncionarioVinculado;

    @Column(name = "estadoConexao", nullable = false, length = 40)
    private String estadoConexao; // 'online', 'offline', 'connecting'

    @Column(name = "nivelBateria")
    private Integer nivelBateria;

    @Column(name = "versaoFirmware", length = 60)
    private String versaoFirmware;

    @Column(name = "enderecoIp", length = 90)
    private String enderecoIp;

    @Column(name = "portaSerial", length = 50)
    private String portaSerial;

    @Column(name = "ultimaConexao")
    private LocalDateTime ultimaConexao;

    @Column(name = "ultimaDesconexao")
    private LocalDateTime ultimaDesconexao;

    @Column(name = "ultimaSincronizacao")
    private LocalDateTime ultimaSincronizacao;

    @Column(name = "dataCadastro", nullable = false)
    private LocalDateTime dataCadastro;
}
