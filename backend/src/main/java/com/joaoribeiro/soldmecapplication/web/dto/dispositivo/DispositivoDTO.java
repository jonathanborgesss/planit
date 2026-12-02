package com.joaoribeiro.soldmecapplication.web.dto.dispositivo;

import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DispositivoDTO {
    private Integer idDispositivo;
    private String code; // ESP32-PLANIT-01
    private String name; // ESP32 PlanIT (Físico USB)
    private String status; // online, offline, connecting
    private String serialPort; // COM3, /dev/ttyUSB0...
    private String lastConnected;
    private String lastDisconnected;
    private String lastCommunication;
    private Long pendingTasksCount;
    private Long processedTasksCount;
    private Integer battery;
    private String firmwareVersion;
    private Integer idFuncionarioVinculado;
    private Integer idFuncionario;
    private String employeeId; // FUN-002
    private String employeeName; // Ana Oliveira
}
