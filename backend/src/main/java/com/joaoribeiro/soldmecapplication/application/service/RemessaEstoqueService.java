package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import com.joaoribeiro.soldmecapplication.domain.model.estoque.Fornecedor;
import com.joaoribeiro.soldmecapplication.domain.model.estoque.ItemRemessaEstoque;
import com.joaoribeiro.soldmecapplication.domain.model.estoque.MovimentacaoEstoque;
import com.joaoribeiro.soldmecapplication.domain.model.estoque.RemessaEstoque;
import com.joaoribeiro.soldmecapplication.domain.model.material.Material;
import com.joaoribeiro.soldmecapplication.domain.model.tarefa.TarefaMaterial;
import com.joaoribeiro.soldmecapplication.domain.repository.*;
import com.joaoribeiro.soldmecapplication.infrastructure.util.NFeValidator;
import com.joaoribeiro.soldmecapplication.web.dto.estoque.CadastroRemessaDTO;
import com.joaoribeiro.soldmecapplication.web.dto.estoque.ItemRemessaDTO;
import com.joaoribeiro.soldmecapplication.web.dto.estoque.MaterialTarefaStatusDTO;
import com.joaoribeiro.soldmecapplication.web.dto.estoque.RemessaDetalheDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/* Servico de gestao de remessas NFe movimentacoes e estoque contabil */
@Slf4j
@Service
@RequiredArgsConstructor
public class RemessaEstoqueService {

    private final FornecedorRepository fornecedorRepository;
    private final RemessaEstoqueRepository remessaRepository;
    private final ItemRemessaEstoqueRepository itemRemessaRepository;
    private final MovimentacaoEstoqueRepository movimentacaoRepository;
    private final MaterialRepository materialRepository;
    private final TarefaMaterialRepository tarefaMaterialRepository;
    private final AuditoriaService auditoriaService;

    // Cadastra uma remessa de estoque com validacao estrita de NFe e CNPJ
    @Transactional
    public RemessaDetalheDTO cadastrarRemessa(CadastroRemessaDTO dto, String autor) {
        if (dto.getCnpj() == null || !NFeValidator.isCnpjValido(dto.getCnpj())) {
            throw new SoldMecException("CNPJ inválido", "INVALID_CNPJ", HttpStatus.BAD_REQUEST, "O CNPJ informado é inválido.");
        }

        if (dto.getChaveAcesso() == null || !NFeValidator.isChaveNFeValida(dto.getChaveAcesso())) {
            throw new SoldMecException("Chave de acesso NF-e inválida", "INVALID_NFE_KEY", HttpStatus.BAD_REQUEST, "A chave deve ter 44 dígitos com dígito verificador válido.");
        }

        String chaveLimpa = dto.getChaveAcesso().replaceAll("\\D", "");
        if (remessaRepository.existsByChaveAcesso(chaveLimpa)) {
            throw new SoldMecException("NF-e já cadastrada", "NFE_DUPLICATED", HttpStatus.CONFLICT, "Esta chave de NF-e já foi importada anteriormente.");
        }

        if (dto.getItens() == null || dto.getItens().isEmpty()) {
            throw new SoldMecException("Itens obrigatórios", "EMPTY_ITEMS", HttpStatus.BAD_REQUEST, "Informe ao menos um material na remessa.");
        }

        String cnpjLimpo = dto.getCnpj().replaceAll("\\D", "");
        // Resolver ou cadastrar fornecedor
        Fornecedor fornecedor = fornecedorRepository.findByCnpj(cnpjLimpo).orElseGet(() -> {
            Fornecedor novo = Fornecedor.builder()
                    .cnpj(cnpjLimpo)
                    .razaoSocial(dto.getRazaoSocial() != null && !dto.getRazaoSocial().isBlank() ? dto.getRazaoSocial().trim() : "Fornecedor " + cnpjLimpo)
                    .nomeFantasia(dto.getNomeFantasia() != null ? dto.getNomeFantasia().trim() : "")
                    .ativo(true)
                    .dataCadastro(LocalDateTime.now())
                    .build();
            return fornecedorRepository.save(novo);
        });

        // Criar cabecalho da remessa
        RemessaEstoque remessa = RemessaEstoque.builder()
                .idFornecedor(fornecedor.getIdFornecedor())
                .cnpjInformado(cnpjLimpo)
                .nomeFornecedorInformado(fornecedor.getRazaoSocial())
                .numeroNota(dto.getNumeroNota() != null ? dto.getNumeroNota().trim() : "")
                .serieNota(dto.getSerieNota() != null ? dto.getSerieNota().trim() : "")
                .chaveAcesso(chaveLimpa)
                .dataEntrada(LocalDateTime.now())
                .autor(autor != null ? autor : "GESTOR")
                .build();

        remessa = remessaRepository.save(remessa);

        List<ItemRemessaDTO> itensProcessados = new ArrayList<>();

        for (ItemRemessaDTO itemDto : dto.getItens()) {
            if (itemDto.getQuantidade() == null || itemDto.getQuantidade() <= 0) {
                throw new SoldMecException("Quantidade inválida", "INVALID_QUANTITY", HttpStatus.BAD_REQUEST, "A quantidade deve ser maior que zero.");
            }

            Material material = materialRepository.findById(itemDto.getIdMaterial())
                    .orElseThrow(() -> new SoldMecException("Material não encontrado", "MATERIAL_NOT_FOUND", HttpStatus.BAD_REQUEST, "Material id " + itemDto.getIdMaterial() + " não existe."));

            // Salvar item da remessa
            ItemRemessaEstoque item = ItemRemessaEstoque.builder()
                    .idRemessaEstoque(remessa.getIdRemessaEstoque())
                    .idMaterial(material.getIdMaterial())
                    .quantidade(itemDto.getQuantidade())
                    .valorUnitario(itemDto.getValorUnitario())
                    .build();
            item = itemRemessaRepository.save(item);

            // Atualizar saldo do material
            int saldoAnterior = material.getSaldoEstoque();
            int saldoNovo = saldoAnterior + itemDto.getQuantidade();
            material.setSaldoEstoque(saldoNovo);
            materialRepository.save(material);

            // Gravar livro de movimentacoes
            MovimentacaoEstoque mov = MovimentacaoEstoque.builder()
                    .idMaterial(material.getIdMaterial())
                    .tipo("ENTRADA")
                    .quantidade(itemDto.getQuantidade())
                    .saldoApos(saldoNovo)
                    .idItemRemessaEstoque(item.getIdItemRemessaEstoque())
                    .motivo("Entrada via NF-e " + chaveLimpa)
                    .autor(autor != null ? autor : "GESTOR")
                    .dataHora(LocalDateTime.now())
                    .build();
            movimentacaoRepository.save(mov);

            itensProcessados.add(ItemRemessaDTO.builder()
                    .idMaterial(material.getIdMaterial())
                    .codigoMaterial(material.getCodigoMaterial())
                    .nomeMaterial(material.getNome())
                    .quantidade(item.getQuantidade())
                    .valorUnitario(item.getValorUnitario())
                    .build());
        }

        // Registrar log de auditoria
        auditoriaService.registrarLogComOrigem(
                autor != null ? autor : "GESTOR",
                2, // Area Materiais
                "Entrada de Estoque NF-e",
                "INSERT",
                "RemessaEstoque",
                String.valueOf(remessa.getIdRemessaEstoque()),
                "Remessa lançada via NF-e " + chaveLimpa + " com " + itensProcessados.size() + " itens",
                "Gestor",
                "Web",
                null,
                null
        );

        return toDetalheDTO(remessa, fornecedor.getRazaoSocial(), itensProcessados);
    }

    // Estorna uma remessa de estoque revertendo os saldos de materiais
    @Transactional
    public void estornarRemessa(Integer idRemessa, String motivo, String autor) {
        RemessaEstoque remessa = remessaRepository.findById(idRemessa)
                .orElseThrow(() -> new SoldMecException("Remessa não encontrada", "REMESSA_NOT_FOUND", HttpStatus.NOT_FOUND, "Remessa não encontrada."));

        if (remessa.getDataEstorno() != null) {
            throw new SoldMecException("Remessa já estornada", "ALREADY_REVERSED", HttpStatus.BAD_REQUEST, "Esta remessa já foi estornada anteriormente.");
        }

        List<ItemRemessaEstoque> itens = itemRemessaRepository.findByIdRemessaEstoque(idRemessa);

        // Validar se ha saldo suficiente para todos itens
        for (ItemRemessaEstoque item : itens) {
            Material m = materialRepository.findById(item.getIdMaterial()).orElse(null);
            if (m != null && m.getSaldoEstoque() < item.getQuantidade()) {
                throw new SoldMecException("Saldo insuficiente", "INSUFFICIENT_STOCK", HttpStatus.BAD_REQUEST,
                        "O saldo atual do material " + m.getNome() + " (" + m.getSaldoEstoque() + ") é menor que a quantidade a estornar (" + item.getQuantidade() + ").");
            }
        }

        // Executar estorno dos saldos
        for (ItemRemessaEstoque item : itens) {
            Material m = materialRepository.findById(item.getIdMaterial()).orElse(null);
            if (m != null) {
                int saldoAnterior = m.getSaldoEstoque();
                int saldoNovo = saldoAnterior - item.getQuantidade();
                m.setSaldoEstoque(saldoNovo);
                materialRepository.save(m);

                // Registrar movimentacao de estorno
                MovimentacaoEstoque mov = MovimentacaoEstoque.builder()
                        .idMaterial(m.getIdMaterial())
                        .tipo("ESTORNO")
                        .quantidade(-item.getQuantidade())
                        .saldoApos(saldoNovo)
                        .idItemRemessaEstoque(item.getIdItemRemessaEstoque())
                        .motivo("Estorno de NF-e: " + (motivo != null ? motivo : "Cancelamento de remessa"))
                        .autor(autor != null ? autor : "GESTOR")
                        .dataHora(LocalDateTime.now())
                        .build();
                movimentacaoRepository.save(mov);
            }
        }

        // Atualizar remessa como estornada
        remessa.setDataEstorno(LocalDateTime.now());
        remessa.setMotivoEstorno(motivo != null ? motivo : "Estorno administrativo");
        remessa.setEstornadoPor(autor != null ? autor : "GESTOR");
        remessaRepository.save(remessa);

        // Registrar auditoria
        auditoriaService.registrarLogComOrigem(
                autor != null ? autor : "GESTOR",
                2,
                "Estorno de Remessa NF-e",
                "UPDATE",
                "RemessaEstoque",
                String.valueOf(remessa.getIdRemessaEstoque()),
                "Remessa estornada. Motivo: " + motivo,
                "Gestor",
                "Web",
                null,
                null
        );
    }

    // Retorna a listagem de todas as remessas
    @Transactional(readOnly = true)
    public List<RemessaDetalheDTO> listarRemessas() {
        return remessaRepository.findAll().stream()
                .sorted((a, b) -> b.getIdRemessaEstoque().compareTo(a.getIdRemessaEstoque()))
                .map(this::carregarDetalhe)
                .toList();
    }

    // Retorna detalhes completos de uma remessa
    @Transactional(readOnly = true)
    public RemessaDetalheDTO buscarPorId(Integer idRemessa) {
        RemessaEstoque remessa = remessaRepository.findById(idRemessa)
                .orElseThrow(() -> new SoldMecException("Remessa não encontrada", "NOT_FOUND", HttpStatus.NOT_FOUND, "Remessa não encontrada."));
        return carregarDetalhe(remessa);
    }

    // Consulta status de disponibilidade de materiais para uma tarefa
    @Transactional(readOnly = true)
    public List<MaterialTarefaStatusDTO> consultarStatusMateriaisTarefa(Integer idTarefa) {
        List<TarefaMaterial> mats = tarefaMaterialRepository.findByIdTarefa(idTarefa);
        List<MaterialTarefaStatusDTO> result = new ArrayList<>();

        for (TarefaMaterial tm : mats) {
            Material m = materialRepository.findById(tm.getIdMaterial()).orElse(null);
            if (m == null) continue;

            int necessaria = tm.getQuantidadeNecessaria() != null ? tm.getQuantidadeNecessaria() : 0;
            int saldo = m.getSaldoEstoque() != null ? m.getSaldoEstoque() : 0;
            int alocada = 0; // Quantidade ja disponibilizada
            int faltante = Math.max(0, necessaria - alocada);

            String status;
            if (faltante == 0) {
                status = "DISPONIVEL";
            } else if (saldo >= faltante) {
                status = "DISPONIVEL";
            } else if (saldo > 0) {
                status = "PARCIAL";
            } else {
                status = "INDISPONIVEL";
            }

            result.add(MaterialTarefaStatusDTO.builder()
                    .idMaterial(m.getIdMaterial())
                    .codigoMaterial(m.getCodigoMaterial())
                    .nomeMaterial(m.getNome())
                    .quantidadeNecessaria(necessaria)
                    .saldoEstoque(saldo)
                    .quantidadeAlocada(alocada)
                    .quantidadeFaltante(faltante)
                    .statusDisponibilidade(status)
                    .build());
        }

        return result;
    }

    // Consulta paginada do livro de movimentacoes de estoque
    @Transactional(readOnly = true)
    public Page<MovimentacaoEstoque> listarMovimentacoes(Integer idMaterial, String tipo, Pageable pageable) {
        return movimentacaoRepository.findComFiltros(idMaterial, tipo, pageable);
    }

    // Carrega detalhes e itens da remessa
    private RemessaDetalheDTO carregarDetalhe(RemessaEstoque r) {
        String nomeFornecedor = fornecedorRepository.findById(r.getIdFornecedor())
                .map(Fornecedor::getRazaoSocial)
                .orElse(r.getNomeFornecedorInformado());

        List<ItemRemessaEstoque> itens = itemRemessaRepository.findByIdRemessaEstoque(r.getIdRemessaEstoque());
        List<ItemRemessaDTO> itemDTOs = new ArrayList<>();
        for (ItemRemessaEstoque it : itens) {
            String codigo = "";
            String nome = "";
            var optM = materialRepository.findById(it.getIdMaterial());
            if (optM.isPresent()) {
                codigo = optM.get().getCodigoMaterial();
                nome = optM.get().getNome();
            }
            itemDTOs.add(ItemRemessaDTO.builder()
                    .idMaterial(it.getIdMaterial())
                    .codigoMaterial(codigo)
                    .nomeMaterial(nome)
                    .quantidade(it.getQuantidade())
                    .valorUnitario(it.getValorUnitario())
                    .build());
        }

        return toDetalheDTO(r, nomeFornecedor, itemDTOs);
    }

    // Monta DTO de detalhes da remessa
    private RemessaDetalheDTO toDetalheDTO(RemessaEstoque r, String fornecedor, List<ItemRemessaDTO> itens) {
        return RemessaDetalheDTO.builder()
                .idRemessaEstoque(r.getIdRemessaEstoque())
                .cnpj(r.getCnpjInformado())
                .fornecedor(fornecedor)
                .numeroNota(r.getNumeroNota())
                .serieNota(r.getSerieNota())
                .chaveAcesso(r.getChaveAcesso())
                .dataEntrada(r.getDataEntrada() != null ? r.getDataEntrada().toString() : "")
                .autor(r.getAutor())
                .estornado(r.getDataEstorno() != null)
                .dataEstorno(r.getDataEstorno() != null ? r.getDataEstorno().toString() : null)
                .motivoEstorno(r.getMotivoEstorno())
                .estornadoPor(r.getEstornadoPor())
                .itens(itens)
                .build();
    }
}
