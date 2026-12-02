package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import com.joaoribeiro.soldmecapplication.domain.model.material.Material;
import com.joaoribeiro.soldmecapplication.domain.repository.MaterialRepository;
import com.joaoribeiro.soldmecapplication.web.dto.material.MaterialDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class MaterialService {

    private final MaterialRepository materialRepository;
    private final AuditoriaService auditoriaService;
    private final JdbcTemplate jdbcTemplate;

    @Transactional(readOnly = true)
    public List<MaterialDTO> listarTodos() {
        return materialRepository.findAll().stream()
                .map(this::toDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public MaterialDTO buscarPorIdOuCodigo(String idOuCodigo) {
        return toDTO(findEntity(idOuCodigo));
    }

    @Transactional
    public MaterialDTO cadastrar(MaterialDTO dto) {
        if (dto.getName() == null || dto.getName().isBlank()) {
            throw new SoldMecException("Nome obrigatório", "INVALID_NAME", HttpStatus.BAD_REQUEST, "Informe o nome do material.");
        }
        if (dto.getUnit() == null || dto.getUnit().isBlank()) {
            throw new SoldMecException("Unidade obrigatória", "INVALID_UNIT", HttpStatus.BAD_REQUEST, "Informe a unidade de medida.");
        }
        if (dto.getStock() == null || dto.getStock() < 0) {
            throw new SoldMecException("Saldo inválido", "INVALID_STOCK", HttpStatus.BAD_REQUEST, "O saldo em estoque deve ser zero ou positivo.");
        }
        if (dto.getMinimum() == null || dto.getMinimum() < 0) {
            throw new SoldMecException("Estoque mínimo inválido", "INVALID_MINIMUM", HttpStatus.BAD_REQUEST, "O estoque mínimo deve ser zero ou positivo.");
        }

        String codigo = dto.getCode();
        if (codigo == null || codigo.isBlank()) {
            codigo = dto.getId();
        }
        if (codigo == null || codigo.isBlank() || materialRepository.existsByCodigoMaterial(codigo.trim())) {
            codigo = gerarProximoCodigo();
        } else {
            codigo = codigo.trim();
        }

        String[] locParts = parseLocation(dto.getLocation());
        String tipoLocal = locParts[0];
        String especificacao = locParts[1];
        String posicaoNumero = locParts[2];
        String siglaUnidade = dto.getUnit().trim().toUpperCase();

        try {
            java.util.Map<String, Object> res = jdbcTemplate.queryForMap(
                    "DECLARE @id INT; EXEC dbo.sp_InserirMaterial " +
                    "@idEmpresa = 1, @codigoMaterial = ?, @nome = ?, @siglaUnidade = ?, " +
                    "@saldoEstoque = ?, @estoqueMinimo = ?, @tipoLocal = ?, @especificacao = ?, " +
                    "@posicaoNumero = ?, @ator = 'USUARIO', @idMaterialGerado = @id OUTPUT;",
                    codigo,
                    dto.getName().trim(),
                    siglaUnidade,
                    dto.getStock(),
                    dto.getMinimum(),
                    tipoLocal,
                    especificacao,
                    posicaoNumero
            );
            Integer idGerado = ((Number) res.get("idMaterial")).intValue();

            log.info("Material inserido via procedure sp_InserirMaterial: id={}, codigo={}", idGerado, codigo);
            return buscarPorIdOuCodigo(String.valueOf(idGerado));
        } catch (Exception e) {
            log.warn("Fallback para inserção JPA devido a: {}", e.getMessage());
            Material m = Material.builder()
                    .idEmpresa(1)
                    .codigoMaterial(codigo)
                    .nome(dto.getName().trim())
                    .unidade(dto.getUnit().trim())
                    .saldoEstoque(dto.getStock())
                    .estoqueMinimo(dto.getMinimum())
                    .localizacaoArmazem(dto.getLocation() != null ? dto.getLocation().trim() : "Almoxarifado Principal")
                    .dataCadastro(LocalDateTime.now())
                    .build();

            m = materialRepository.save(m);
            auditoriaService.registrarLog(
                    "USUARIO",
                    2, // Materiais
                    "Cadastro de material: " + m.getNome(),
                    "INSERT",
                    "Material",
                    String.valueOf(m.getIdMaterial()),
                    "Material " + m.getNome() + " cadastrado com código " + m.getCodigoMaterial() + " e saldo inicial " + m.getSaldoEstoque() + " " + m.getUnidade()
            );
            return toDTO(m);
        }
    }

    @Transactional
    public MaterialDTO atualizar(String idOuCodigo, MaterialDTO dto) {
        Material m = findEntity(idOuCodigo);
        int saldoAnterior = m.getSaldoEstoque() != null ? m.getSaldoEstoque() : 0;
        int minAnterior = m.getEstoqueMinimo() != null ? m.getEstoqueMinimo() : 0;

        if (dto.getStock() != null && dto.getStock() < 0) {
            throw new SoldMecException("Saldo inválido", "INVALID_STOCK", HttpStatus.BAD_REQUEST, "O saldo em estoque deve ser zero ou positivo.");
        }
        if (dto.getMinimum() != null && dto.getMinimum() < 0) {
            throw new SoldMecException("Estoque mínimo inválido", "INVALID_MINIMUM", HttpStatus.BAD_REQUEST, "O estoque mínimo deve ser zero ou positivo.");
        }

        String[] locParts = (dto.getLocation() != null && !dto.getLocation().isBlank()) ? parseLocation(dto.getLocation()) : null;
        String tipoLocal = locParts != null ? locParts[0] : null;
        String especificacao = locParts != null ? locParts[1] : null;
        String posicaoNumero = locParts != null ? locParts[2] : null;
        String sigla = (dto.getUnit() != null && !dto.getUnit().isBlank()) ? dto.getUnit().trim().toUpperCase() : null;
        String nome = (dto.getName() != null && !dto.getName().isBlank()) ? dto.getName().trim() : null;

        try {
            jdbcTemplate.update(
                    "EXEC dbo.sp_AtualizarMaterial @idMaterial = ?, @nome = ?, @siglaUnidade = ?, " +
                    "@saldoEstoque = ?, @estoqueMinimo = ?, @tipoLocal = ?, @especificacao = ?, " +
                    "@posicaoNumero = ?, @ator = 'USUARIO'",
                    m.getIdMaterial(),
                    nome,
                    sigla,
                    m.getSaldoEstoque(), // Saldo preservado contabilisticamente
                    dto.getMinimum(),
                    tipoLocal,
                    especificacao,
                    posicaoNumero
            );
            log.info("Material id={} atualizado com sucesso via sp_AtualizarMaterial", m.getIdMaterial());
            return buscarPorIdOuCodigo(String.valueOf(m.getIdMaterial()));
        } catch (Exception e) {
            log.warn("Fallback para atualização JPA devido a: {}", e.getMessage());
            if (dto.getName() != null && !dto.getName().isBlank()) {
                m.setNome(dto.getName().trim());
            }
            if (dto.getUnit() != null && !dto.getUnit().isBlank()) {
                m.setUnidade(dto.getUnit().trim());
            }
            // Alteracao direta de saldo desativada contabilisticamente
            if (dto.getMinimum() != null) {
                m.setEstoqueMinimo(dto.getMinimum());
            }
            if (dto.getLocation() != null) {
                m.setLocalizacaoArmazem(dto.getLocation().trim());
            }

            m = materialRepository.save(m);

            auditoriaService.registrarLog(
                    "USUARIO",
                    2, // Materiais
                    "Alteração de material: " + m.getNome(),
                    "UPDATE",
                    "Material",
                    String.valueOf(m.getIdMaterial()),
                    "Material " + m.getNome() + " (" + m.getCodigoMaterial() + ") atualizado. Saldo: " + saldoAnterior + " -> " + m.getSaldoEstoque() + "; Mínimo: " + minAnterior + " -> " + m.getEstoqueMinimo()
            );

            return toDTO(m);
        }
    }

    @Transactional
    public void excluir(String idOuCodigo) {
        Material m = findEntity(idOuCodigo);
        materialRepository.delete(m);
        auditoriaService.registrarLog(
                "USUARIO",
                2, // Materiais
                "Exclusão de material: " + m.getNome(),
                "DELETE",
                "Material",
                String.valueOf(m.getIdMaterial()),
                "Material " + m.getNome() + " (" + m.getCodigoMaterial() + ") excluído do estoque."
        );
    }

    private Material findEntity(String idOuCodigo) {
        if (idOuCodigo == null || idOuCodigo.isBlank()) {
            throw new SoldMecException("Identificador inválido", "INVALID_ID", HttpStatus.BAD_REQUEST, "ID de material não fornecido.");
        }

        Optional<Material> opt = materialRepository.findByCodigoMaterial(idOuCodigo.trim());
        if (opt.isPresent()) return opt.get();

        try {
            int numericId = Integer.parseInt(idOuCodigo.trim().replace("MAT-", "").replace("mat-", ""));
            return materialRepository.findById(numericId)
                    .orElseThrow(() -> new SoldMecException("Material não encontrado", "MATERIAL_NOT_FOUND", HttpStatus.NOT_FOUND, "Material não encontrado: " + idOuCodigo));
        } catch (NumberFormatException e) {
            throw new SoldMecException("Material não encontrado", "MATERIAL_NOT_FOUND", HttpStatus.NOT_FOUND, "Material não encontrado: " + idOuCodigo);
        }
    }

    private String[] parseLocation(String loc) {
        if (loc != null && !loc.isBlank()) {
            Pattern p = Pattern.compile("^([A-Za-zÀ-ÿ]+)\\s+([A-Za-z0-9]+)-([A-Za-z0-9]+)$");
            Matcher m = p.matcher(loc.trim());
            if (m.matches()) {
                return new String[]{ m.group(1), m.group(2), m.group(3) };
            }
            String[] tokens = loc.trim().split("\\s+");
            if (tokens.length >= 3) {
                return new String[]{ tokens[0], tokens[1], tokens[2] };
            } else if (tokens.length == 2) {
                return new String[]{ tokens[0], tokens[1], "01" };
            } else {
                return new String[]{ tokens[0], "A", "01" };
            }
        }
        return new String[]{ "Prateleira", "A", "01" };
    }

    private String gerarProximoCodigo() {
        try {
            String cod = jdbcTemplate.queryForObject(
                    "DECLARE @cod NVARCHAR(30); EXEC dbo.sp_GerarProximoCodigo 'Material', @cod OUTPUT; SELECT @cod;",
                    String.class
            );
            if (cod != null && !cod.isBlank()) return cod;
        } catch (Exception ignored) {}

        List<Material> all = materialRepository.findAll();
        int max = 0;
        for (Material m : all) {
            if (m.getCodigoMaterial() != null && m.getCodigoMaterial().startsWith("MAT-")) {
                try {
                    int num = Integer.parseInt(m.getCodigoMaterial().substring(4));
                    if (num > max) max = num;
                } catch (NumberFormatException ignored) {}
            }
        }
        return String.format("MAT-%03d", max + 1);
    }

    public MaterialDTO toDTO(Material m) {
        return MaterialDTO.builder()
                .idMaterial(m.getIdMaterial())
                .id(m.getCodigoMaterial())
                .code(m.getCodigoMaterial())
                .name(m.getNome())
                .unit(m.getUnidade())
                .stock(m.getSaldoEstoque())
                .minimum(m.getEstoqueMinimo())
                .location(m.getLocalizacaoArmazem())
                .build();
    }
}
