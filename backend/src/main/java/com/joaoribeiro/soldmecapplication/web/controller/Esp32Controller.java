package com.joaoribeiro.soldmecapplication.web.controller;

import com.joaoribeiro.soldmecapplication.web.dto.esp.SendDTO;
import com.joaoribeiro.soldmecapplication.web.dto.esp.TaskReceiveDTO;
import com.joaoribeiro.soldmecapplication.web.dto.esp.TimeReceiveDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/esp32")
@Tag(name = "ESP-32", description = "Endpoints para comunicação com o dispositivo ESP-32")
public class Esp32Controller {

    @Operation(
            summary = "Receber atualização de status do ESP-32 (SendDTO)",
            description = "Endpoint para receber confirmações do ESP-32 (tipo 2=Recebido, 3=Iniciado, 4=Pausado, 5=Adiado, 6=Concluído)"
    )
    @PostMapping("/telemetria")
    public ResponseEntity<Void> receberTelemetria(@RequestBody(required = false) @Valid SendDTO payload) {
        return ResponseEntity.ok().build();
    }

    @Operation(
            summary = "Obter tarefa para o ESP-32 (TaskReceiveDTO)",
            description = "Endpoint para o ESP-32 consultar a tarefa atribuída com lista de materiais (tipo 1)"
    )
    @GetMapping("/tarefa/{idPlanit}")
    public ResponseEntity<TaskReceiveDTO> obterTarefa(@PathVariable("idPlanit") Integer idPlanit) {
        return ResponseEntity.ok().build();
    }

    @Operation(
            summary = "Obter sincronização de tempo para o ESP-32 (TimeReceiveDTO)",
            description = "Endpoint para o ESP-32 sincronizar seu relógio/timestamp (tipo 0)"
    )
    @GetMapping("/tempo/{idPlanit}")
    public ResponseEntity<TimeReceiveDTO> obterTempo(@PathVariable("idPlanit") Integer idPlanit) {
        TimeReceiveDTO timeDto = TimeReceiveDTO.builder()
                .idPlanit(idPlanit)
                .tipo(0)
                .tempo(System.currentTimeMillis() / 1000)
                .build();
        return ResponseEntity.ok(timeDto);
    }

    @Operation(
            summary = "Checar conexão com ESP-32",
            description = "Endpoint de teste para verificar se o backend está acessível para o ESP-32"
    )
    @GetMapping("/ping")
    public ResponseEntity<String> ping() {
        return ResponseEntity.ok("PONG - ESP-32 endpoint online");
    }
}
