package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.application.service.DispositivoService;
import com.joaoribeiro.soldmecapplication.application.service.Esp32UsbSerialService;
import com.joaoribeiro.soldmecapplication.web.dto.dispositivo.DispositivoDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/dispositivos")
@Tag(name = "Dispositivos", description = "Monitoramento do único dispositivo físico ESP32 conectado por USB")
public class DispositivoController {

    private final DispositivoService dispositivoService;
    private final Esp32UsbSerialService esp32UsbSerialService;

    @Operation(summary = "Listar dispositivos", description = "Retorna o status do único ESP32 físico existente no projeto")
    @GetMapping
    public ResponseEntity<List<DispositivoDTO>> listarDispositivos() {
        return ResponseEntity.ok(dispositivoService.listarDispositivos());
    }

    @Operation(summary = "Obter status detalhado do ESP32", description = "Retorna porta serial, status de conexão e contadores de tarefas")
    @GetMapping("/status")
    public ResponseEntity<DispositivoDTO> obterStatus() {
        return ResponseEntity.ok(dispositivoService.obterDispositivoUnicoDTO());
    }

    @Operation(summary = "Forçar tentativa de detecção e reconexão USB", description = "Dispara varredura das portas seriais do computador")
    @PostMapping("/reconectar")
    public ResponseEntity<DispositivoDTO> forcarReconexao() {
        esp32UsbSerialService.tentarConexaoSerial();
        return ResponseEntity.ok(dispositivoService.obterDispositivoUnicoDTO());
    }
}
