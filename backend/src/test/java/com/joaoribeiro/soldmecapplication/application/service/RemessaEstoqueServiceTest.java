package com.joaoribeiro.soldmecapplication.application.service;

import com.joaoribeiro.soldmecapplication.domain.exception.SoldMecException;
import com.joaoribeiro.soldmecapplication.domain.model.estoque.*;
import com.joaoribeiro.soldmecapplication.domain.model.material.Material;
import com.joaoribeiro.soldmecapplication.domain.repository.*;
import com.joaoribeiro.soldmecapplication.web.dto.estoque.CadastroRemessaDTO;
import com.joaoribeiro.soldmecapplication.web.dto.estoque.ItemRemessaDTO;
import com.joaoribeiro.soldmecapplication.web.dto.estoque.RemessaDetalheDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/* Testes unitarios de remessas NFe movimentacoes e estoque contabil */
@ExtendWith(MockitoExtension.class)
class RemessaEstoqueServiceTest {

    @Mock
    private FornecedorRepository fornecedorRepository;
    @Mock
    private RemessaEstoqueRepository remessaRepository;
    @Mock
    private ItemRemessaEstoqueRepository itemRemessaRepository;
    @Mock
    private MovimentacaoEstoqueRepository movimentacaoRepository;
    @Mock
    private MaterialRepository materialRepository;
    @Mock
    private TarefaMaterialRepository tarefaMaterialRepository;
    @Mock
    private AuditoriaService auditoriaService;

    @InjectMocks
    private RemessaEstoqueService remessaService;

    // Entrada por remessa incrementa o saldo contabil do material
    @Test
    @DisplayName("Cadastrar remessa com NFe valida incrementa saldo do estoque e grava movimentacao")
    void deveCadastrarRemessaComSucesso() {
        String cnpj = "11.222.333/0001-81";
        String chave = "35230911222333000181550010000010011000000010";

        CadastroRemessaDTO dto = CadastroRemessaDTO.builder()
                .cnpj(cnpj)
                .razaoSocial("Fornecedor Teste LTDA")
                .numeroNota("1001")
                .serieNota("1")
                .chaveAcesso(chave)
                .itens(List.of(
                        ItemRemessaDTO.builder()
                                .idMaterial(1)
                                .quantidade(50)
                                .build()
                ))
                .build();

        when(remessaRepository.existsByChaveAcesso(anyString())).thenReturn(false);
        when(fornecedorRepository.findByCnpj(anyString())).thenReturn(Optional.of(
                Fornecedor.builder().idFornecedor(1).cnpj("11222333000181").razaoSocial("Fornecedor Teste LTDA").build()
        ));

        RemessaEstoque remessaSalva = RemessaEstoque.builder()
                .idRemessaEstoque(1)
                .numeroNota("1001")
                .serieNota("1")
                .chaveAcesso("35230911222333000181550010000010011000000010")
                .dataEntrada(LocalDateTime.now())
                .idFornecedor(1)
                .cnpjInformado("11222333000181")
                .nomeFornecedorInformado("Fornecedor Teste LTDA")
                .autor("GESTOR")
                .build();
        when(remessaRepository.save(any(RemessaEstoque.class))).thenReturn(remessaSalva);

        ItemRemessaEstoque itemSalvo = ItemRemessaEstoque.builder()
                .idItemRemessaEstoque(1)
                .idRemessaEstoque(1)
                .idMaterial(1)
                .quantidade(50)
                .build();
        when(itemRemessaRepository.save(any(ItemRemessaEstoque.class))).thenReturn(itemSalvo);

        Material mat = Material.builder()
                .idMaterial(1)
                .nome("Eletrodo 2.5mm")
                .saldoEstoque(10)
                .build();
        when(materialRepository.findById(1)).thenReturn(Optional.of(mat));

        RemessaDetalheDTO resultado = remessaService.cadastrarRemessa(dto, "GESTOR");

        // Verifica incremento do saldo e gravacao contabil
        assertNotNull(resultado);
        assertEquals(60, mat.getSaldoEstoque());
        verify(materialRepository).save(mat);
        verify(movimentacaoRepository).save(any(MovimentacaoEstoque.class));
    }

    // Estorno deve ser rejeitado se o saldo atual for insuficiente
    @Test
    @DisplayName("Estorno de remessa deve ser bloqueado quando saldo disponivel for menor que o estornado")
    void deveBloquearEstornoComSaldoInsuficiente() {
        Integer idRemessa = 10;

        RemessaEstoque remessa = RemessaEstoque.builder()
                .idRemessaEstoque(idRemessa)
                .numeroNota("1001")
                .dataEstorno(null)
                .build();
        when(remessaRepository.findById(idRemessa)).thenReturn(Optional.of(remessa));

        // Remessa de 50 unidades
        ItemRemessaEstoque item = ItemRemessaEstoque.builder()
                .idItemRemessaEstoque(1)
                .idRemessaEstoque(idRemessa)
                .idMaterial(1)
                .quantidade(50)
                .build();
        when(itemRemessaRepository.findByIdRemessaEstoque(idRemessa)).thenReturn(List.of(item));

        // Saldo atual de apenas 20 unidades porque 30 foram consumidas
        Material mat = Material.builder()
                .idMaterial(1)
                .nome("Eletrodo 2.5mm")
                .saldoEstoque(20)
                .build();
        when(materialRepository.findById(1)).thenReturn(Optional.of(mat));

        // Bloqueio por integridade contabil
        assertThrows(SoldMecException.class, () ->
                remessaService.estornarRemessa(idRemessa, "Erro de digitacao", "GESTOR")
        );
    }
}
