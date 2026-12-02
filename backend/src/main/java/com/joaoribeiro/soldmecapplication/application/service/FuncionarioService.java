package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import com.joaoribeiro.soldmecapplication.domain.model.cargo.Cargo;
import com.joaoribeiro.soldmecapplication.domain.model.departamento.Departamento;
import com.joaoribeiro.soldmecapplication.domain.model.funcionario.Funcionario;
import com.joaoribeiro.soldmecapplication.domain.model.preferencia.UsuarioPreferencia;
import com.joaoribeiro.soldmecapplication.domain.model.usuario.Usuario;
import com.joaoribeiro.soldmecapplication.domain.repository.CargoRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.DepartamentoRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.FuncionarioRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.TarefaRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.UserRepository;
import com.joaoribeiro.soldmecapplication.domain.repository.UsuarioPreferenciaRepository;
import com.joaoribeiro.soldmecapplication.web.dto.funcionario.FuncionarioDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class FuncionarioService {

    private final FuncionarioRepository funcionarioRepository;
    private final CargoRepository cargoRepository;
    private final DepartamentoRepository departamentoRepository;
    private final TarefaRepository tarefaRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final UsuarioPreferenciaRepository preferenciaRepository;
    private final PermissaoService permissaoService;
    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    @Transactional(readOnly = true)
    public List<FuncionarioDTO> listarTodos() {
        return funcionarioRepository.findAll().stream()
                .map(this::toDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public FuncionarioDTO buscarPorIdOuMatricula(String idOuMatricula) {
        Funcionario f = findEntity(idOuMatricula);
        return toDTO(f);
    }

    @Transactional
    public FuncionarioDTO cadastrar(FuncionarioDTO dto) {
        if (dto.getName() == null || dto.getName().isBlank()) {
            throw new SoldMecException("Nome obrigatório", "INVALID_NAME", HttpStatus.BAD_REQUEST, "Informe o nome do funcionário.");
        }
        if (dto.getEmail() == null || dto.getEmail().isBlank()) {
            throw new SoldMecException("E-mail obrigatório", "INVALID_EMAIL", HttpStatus.BAD_REQUEST, "Informe um e-mail válido.");
        }
        if (funcionarioRepository.existsByEmailIgnoreCase(dto.getEmail().trim())) {
            throw new SoldMecException("E-mail já cadastrado", "EMAIL_EXISTS", HttpStatus.BAD_REQUEST, "Já existe um funcionário com este e-mail.");
        }

        Cargo cargo = resolverCargo(dto.getJob(), dto.getIdCargo());
        Departamento departamento = resolverDepartamento(dto.getDepartment(), dto.getIdDepartamento());

        String matricula = dto.getId();
        if (matricula == null || matricula.isBlank()) {
            matricula = gerarProximaMatricula();
        } else {
            matricula = matricula.trim();
            if (funcionarioRepository.existsByCodigoMatricula(matricula)) {
                matricula = gerarProximaMatricula();
            }
        }

        Funcionario f = Funcionario.builder()
                .idEmpresa(1)
                .codigoMatricula(matricula)
                .nome(dto.getName().trim())
                .idCargo(cargo.getIdCargo())
                .idDepartamento(departamento.getIdDepartamento())
                .email(dto.getEmail().trim())
                .telefone(dto.getPhone() != null ? dto.getPhone().trim() : "")
                .fotoUrl(dto.getPhoto() != null ? dto.getPhoto() : "")
                .corTema(dto.getColor() != null && !dto.getColor().isBlank() ? dto.getColor() : "sand")
                .ativo(dto.getActive() != null ? dto.getActive() : true)
                .pagamentoHora(dto.getHourlyRate() != null ? java.math.BigDecimal.valueOf(dto.getHourlyRate()) : java.math.BigDecimal.ZERO)
                .versaoPermissoes(1)
                .dataCadastro(LocalDateTime.now())
                .build();

        f = funcionarioRepository.save(f);

        // O trigger dbo.trg_Funcionario_CriarContaUsuario cria automaticamente a conta em dbo.Usuario e preferências.
        // Se foi informada uma senha customizada diferente de 'Senha123', atualizamos a senha.
        if (dto.getPassword() != null && !dto.getPassword().isBlank() && !dto.getPassword().trim().equals("Senha123")) {
            final String customPassword = dto.getPassword().trim();
            userRepository.findByEmail(f.getEmail()).ifPresent(u -> {
                u.setSenhaHash(passwordEncoder.encode(customPassword));
                userRepository.save(u);
            });
        }

        return toDTO(f);
    }

    @Transactional
    public FuncionarioDTO atualizar(String idOuMatricula, FuncionarioDTO dto) {
        Funcionario f = findEntity(idOuMatricula);

        if (dto.getName() != null && !dto.getName().isBlank()) {
            f.setNome(dto.getName().trim());
        }
        if (dto.getEmail() != null && !dto.getEmail().isBlank()) {
            String newEmail = dto.getEmail().trim();
            if (!newEmail.equalsIgnoreCase(f.getEmail()) && funcionarioRepository.existsByEmailIgnoreCase(newEmail)) {
                throw new SoldMecException("E-mail já cadastrado", "EMAIL_EXISTS", HttpStatus.BAD_REQUEST, "Já existe outro funcionário com este e-mail.");
            }
            f.setEmail(newEmail);
        }
        if (dto.getPhone() != null) {
            f.setTelefone(dto.getPhone().trim());
        }
        if (dto.getJob() != null && !dto.getJob().isBlank()) {
            Cargo cargo = resolverCargo(dto.getJob(), dto.getIdCargo());
            f.setIdCargo(cargo.getIdCargo());
        }
        if (dto.getDepartment() != null && !dto.getDepartment().isBlank()) {
            Departamento dep = resolverDepartamento(dto.getDepartment(), dto.getIdDepartamento());
            f.setIdDepartamento(dep.getIdDepartamento());
        }
        if (dto.getPhoto() != null) {
            f.setFotoUrl(dto.getPhoto());
        }
        if (dto.getColor() != null && !dto.getColor().isBlank()) {
            f.setCorTema(dto.getColor());
        }
        if (dto.getActive() != null) {
            f.setAtivo(dto.getActive());
        }
        if (dto.getHourlyRate() != null) {
            f.setPagamentoHora(java.math.BigDecimal.valueOf(dto.getHourlyRate()));
        }

        Funcionario saved = funcionarioRepository.save(f);

        // Atualizar conta de usuário correspondente se existir
        userRepository.findByIdFuncionario(saved.getIdFuncionario()).ifPresent(user -> {
            user.setNome(saved.getNome());
            user.setEmail(saved.getEmail());
            user.setAtivo(saved.getAtivo());
            if (dto.getPassword() != null && !dto.getPassword().isBlank()) {
                user.setSenhaHash(passwordEncoder.encode(dto.getPassword().trim()));
            }
            userRepository.save(user);
        });

        return toDTO(saved);
    }

    @Transactional
    public void excluirOuDesativar(String idOuMatricula) {
        Funcionario f = findEntity(idOuMatricula);

        try {
            jdbcTemplate.update(
                    "EXEC dbo.sp_DesativarFuncionario @idFuncionario = ?, @motivo = ?, @ator = ?",
                    f.getIdFuncionario(),
                    "Desativação via painel administrativo",
                    "ADMIN"
            );
            log.info("Funcionário id={} ({}) desativado com sucesso via sp_DesativarFuncionario", f.getIdFuncionario(), f.getCodigoMatricula());
            f.setAtivo(false);
            f.setDataDesativacao(LocalDateTime.now());
            f.setDesativadoPor("ADMIN");
            funcionarioRepository.save(f);
        } catch (Exception e) {
            String msg = e.getMessage();
            if (msg != null && msg.contains("tarefas em andamento")) {
                throw new SoldMecException(
                        "Funcionário possui tarefas em andamento",
                        "EMPLOYEE_HAS_ACTIVE_TASKS",
                        HttpStatus.BAD_REQUEST,
                        "Reatribua ou finalize as tarefas abertas antes de desativar este funcionário."
                );
            }
            throw new SoldMecException(
                    "Erro ao desativar funcionário",
                    "DEACTIVATE_EMPLOYEE_ERROR",
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    msg != null ? msg : "Erro inesperado ao executar desativação."
            );
        }
    }

    private Funcionario findEntity(String idOuMatricula) {
        if (idOuMatricula == null || idOuMatricula.isBlank()) {
            throw new SoldMecException("Identificador inválido", "INVALID_ID", HttpStatus.BAD_REQUEST, "ID de funcionário não fornecido.");
        }

        Optional<Funcionario> opt = funcionarioRepository.findByCodigoMatricula(idOuMatricula.trim());
        if (opt.isPresent()) return opt.get();

        try {
            int numericId = Integer.parseInt(idOuMatricula.trim().replace("FUN-", "").replace("fun-", ""));
            return funcionarioRepository.findById(numericId)
                    .orElseThrow(() -> new SoldMecException("Funcionário não encontrado", "EMPLOYEE_NOT_FOUND", HttpStatus.NOT_FOUND, "Funcionário não encontrado com ID: " + idOuMatricula));
        } catch (NumberFormatException e) {
            throw new SoldMecException("Funcionário não encontrado", "EMPLOYEE_NOT_FOUND", HttpStatus.NOT_FOUND, "Funcionário não encontrado com matrícula: " + idOuMatricula);
        }
    }

    private Cargo resolverCargo(String jobName, Integer idCargo) {
        if (idCargo != null) {
            return cargoRepository.findById(idCargo).orElseGet(() -> resolverCargoPorNome(jobName));
        }
        return resolverCargoPorNome(jobName);
    }

    private Cargo resolverCargoPorNome(String jobName) {
        String name = (jobName != null && !jobName.isBlank()) ? jobName.trim() : "Técnico operacional";
        return cargoRepository.findByNomeCargoIgnoreCase(name)
                .orElseGet(() -> cargoRepository.save(Cargo.builder()
                        .idEmpresa(1)
                        .nomeCargo(name)
                        .ativo(true)
                        .dataCadastro(LocalDateTime.now())
                        .build()));
    }

    private Departamento resolverDepartamento(String depName, Integer idDepartamento) {
        if (idDepartamento != null) {
            return departamentoRepository.findById(idDepartamento).orElseGet(() -> resolverDepartamentoPorNome(depName));
        }
        return resolverDepartamentoPorNome(depName);
    }

    private Departamento resolverDepartamentoPorNome(String depName) {
        String name = (depName != null && !depName.isBlank()) ? depName.trim() : "Produção";
        return departamentoRepository.findByNomeDepartamentoIgnoreCase(name)
                .orElseGet(() -> departamentoRepository.save(Departamento.builder()
                        .idEmpresa(1)
                        .nomeDepartamento(name)
                        .ativo(true)
                        .dataCadastro(LocalDateTime.now())
                        .build()));
    }

    private String gerarProximaMatricula() {
        try {
            String cod = jdbcTemplate.queryForObject(
                    "DECLARE @cod NVARCHAR(30); EXEC dbo.sp_GerarProximoCodigo 'Funcionario', @cod OUTPUT; SELECT @cod;",
                    String.class
            );
            if (cod != null && !cod.isBlank()) return cod;
        } catch (Exception ignored) {}

        List<Funcionario> all = funcionarioRepository.findAll();
        int max = 0;
        for (Funcionario f : all) {
            if (f.getCodigoMatricula() != null && f.getCodigoMatricula().startsWith("FUN-")) {
                try {
                    int num = Integer.parseInt(f.getCodigoMatricula().substring(4));
                    if (num > max) max = num;
                } catch (NumberFormatException ignored) {}
            }
        }
        return String.format("FUN-%03d", max + 1);
    }

    public FuncionarioDTO toDTO(Funcionario f) {
        String cargoNome = cargoRepository.findById(f.getIdCargo()).map(Cargo::getNomeCargo).orElse("Operacional");
        String depNome = departamentoRepository.findById(f.getIdDepartamento()).map(Departamento::getNomeDepartamento).orElse("Geral");

        Map<String, Boolean> perms = (permissaoService != null && f.getIdFuncionario() != null)
                ? permissaoService.obterMapaPermissoes(f.getIdFuncionario())
                : null;

        return FuncionarioDTO.builder()
                .idFuncionario(f.getIdFuncionario())
                .id(f.getCodigoMatricula())
                .name(f.getNome())
                .job(cargoNome)
                .department(depNome)
                .idCargo(f.getIdCargo())
                .idDepartamento(f.getIdDepartamento())
                .email(f.getEmail())
                .phone(f.getTelefone())
                .color(f.getCorTema() != null ? f.getCorTema() : "sand")
                .photo(f.getFotoUrl() != null ? f.getFotoUrl() : "")
                .active(f.getAtivo())
                .hourlyRate(f.getPagamentoHora() != null ? f.getPagamentoHora().doubleValue() : 0.0)
                .permissionsVersion(f.getVersaoPermissoes() != null ? f.getVersaoPermissoes() : 1)
                .permissions(perms)
                .deactivatedAt(f.getDataDesativacao() != null ? f.getDataDesativacao().toString() : null)
                .deactivatedBy(f.getDesativadoPor())
                .createdAt(f.getDataCadastro() != null ? f.getDataCadastro().toLocalDate().toString() : "")
                .build();
    }
}
