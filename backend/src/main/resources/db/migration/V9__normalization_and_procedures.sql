USE [SoldMec];
GO

/* =========================================================================================
   PLANIT / SOLDMEC - SCRIPT DE NORMALIZAÇÃO, TRIGGERS E STORED PROCEDURES
   Compatibilidade: Microsoft SQL Server 2017+ / Azure SQL / SSMS
   ========================================================================================= */

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

/* =========================================================================================
   PARTE 1: CORREÇÃO INTEGRAL DE CARACTERES ESPECIAIS / UTF-8 MOJIBAKE
   ========================================================================================= */
PRINT N'Iniciando correção de caracteres corrompidos UTF-8...';

BEGIN TRANSACTION;

-- 1.1 Tabela Cargo
UPDATE dbo.Cargo
SET nomeCargo = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(nomeCargo, 
    N'Ã§Ã£', N'çã'), N'Ã§Ãµ', N'ções'), N'Ã¡', N'á'), N'Ã©', N'é'), N'Ã­', N'í'), N'Ã³', N'ó'), N'Ãº', N'ú'), N'Ãª', N'ê')
WHERE nomeCargo COLLATE Latin1_General_BIN LIKE '%Ã%';

-- 1.2 Tabela Departamento
UPDATE dbo.Departamento
SET nomeDepartamento = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(nomeDepartamento, 
    N'Ã§Ã£', N'çã'), N'Ã§Ãµ', N'ções'), N'Ã¡', N'á'), N'Ã©', N'é'), N'Ã­', N'í'), N'Ã³', N'ó'), N'Ãº', N'ú'), N'Ãª', N'ê')
WHERE nomeDepartamento COLLATE Latin1_General_BIN LIKE '%Ã%';

-- 1.3 Tabela Material
UPDATE dbo.Material
SET nome = REPLACE(REPLACE(REPLACE(nome, N'Ã§Ã£', N'çã'), N'Ã£', N'ã'), N'Ã³', N'ó'),
    localizacaoArmazem = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(localizacaoArmazem, 
        NCHAR(0x00C3) + NCHAR(0x0081), N'Á'),
        N'ArmÃ¡rio', N'Armário'), 
        N'Ã rea', N'Área'), 
        N'Ã¡', N'á'), 
        N'Ã ', N'Á ')
WHERE nome COLLATE Latin1_General_BIN LIKE '%Ã%' OR localizacaoArmazem COLLATE Latin1_General_BIN LIKE '%Ã%';

-- 1.4 Tabela StatusTarefa
UPDATE dbo.StatusTarefa
SET nomeStatus = REPLACE(REPLACE(nomeStatus, N'Ã§Ã£', N'çã'), N'Ã¡', N'á'),
    descricao = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(descricao, 
        N'Ã§Ã£', N'çã'), N'Ã­', N'í'), N'Ãº', N'ú'), N'Ã¡', N'á'), N'Ã©', N'é'), N'Ã³', N'ó'), N'Ãª', N'ê'), N'Ã ', N'Á '), N'Ã£', N'ã')
WHERE nomeStatus COLLATE Latin1_General_BIN LIKE '%Ã%' OR descricao COLLATE Latin1_General_BIN LIKE '%Ã%';

-- 1.5 Tabela Perfil
UPDATE dbo.Perfil
SET descricao = REPLACE(REPLACE(REPLACE(descricao, N'Ã§Ã£', N'çã'), N'Ã¡', N'á'), N'Ã©', N'é')
WHERE descricao COLLATE Latin1_General_BIN LIKE '%Ã%';

-- 1.6 Tabela AreaAuditoria
UPDATE dbo.AreaAuditoria
SET nome = REPLACE(REPLACE(REPLACE(nome, N'Ã§Ã£', N'çã'), N'Ã¡', N'á'), N'Ã©', N'é')
WHERE nome COLLATE Latin1_General_BIN LIKE '%Ã%';

-- 1.7 Tabela HistoricoTarefa
UPDATE dbo.HistoricoTarefa
SET descricaoAcao = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(descricaoAcao, 
    N'Ã§Ã£', N'çã'), N'Ã§Ãµ', N'ções'), N'Ã¡', N'á'), N'Ã©', N'é'), N'Ã­', N'í'), N'Ã³', N'ó'), N'Ãº', N'ú'), N'Ãª', N'ê')
WHERE descricaoAcao COLLATE Latin1_General_BIN LIKE '%Ã%';

-- 1.8 Tabela LogAuditoria
UPDATE dbo.LogAuditoria
SET acao = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(acao, 
        N'Ã§Ã£', N'çã'), N'Ã§Ãµ', N'ções'), N'Ã£', N'ã'), N'Ã¡', N'á'), N'Ã©', N'é'), N'Ã­', N'í'), N'Ã³', N'ó'), N'Ãº', N'ú'), N'Ãª', N'ê'), N'Ã ', N'Á '),
    detalhes = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(detalhes, 
        N'Ã§Ã£', N'çã'), N'Ã§Ãµ', N'ções'), N'Ã£', N'ã'), N'Ã¡', N'á'), N'Ã©', N'é'), N'Ã­', N'í'), N'Ã³', N'ó'), N'Ãº', N'ú'), N'Ãª', N'ê'), N'Ã ', N'Á ')
WHERE acao COLLATE Latin1_General_BIN LIKE '%Ã%' OR detalhes COLLATE Latin1_General_BIN LIKE '%Ã%';

COMMIT TRANSACTION;
PRINT N'Correção de UTF-8 finalizada com sucesso!';
GO


/* =========================================================================================
   PARTE 2: CRIAÇÃO DAS TABELAS DE NORMALIZAÇÃO
   ========================================================================================= */
PRINT N'Criando tabelas de normalização...';

-- 2.1 Unidade de Medida (Normalização de Material.unidade)
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = N'UnidadeMedida' AND schema_id = SCHEMA_ID(N'dbo'))
BEGIN
    CREATE TABLE dbo.UnidadeMedida (
        idUnidadeMedida INT IDENTITY(1,1) NOT NULL,
        sigla NVARCHAR(10) NOT NULL,
        descricao NVARCHAR(50) NOT NULL,
        ativo BIT NOT NULL CONSTRAINT DF_UnidadeMedida_Ativo DEFAULT (1),
        CONSTRAINT PK_UnidadeMedida PRIMARY KEY CLUSTERED (idUnidadeMedida ASC),
        CONSTRAINT UQ_UnidadeMedida_Sigla UNIQUE NONCLUSTERED (sigla ASC)
    );

    INSERT INTO dbo.UnidadeMedida (sigla, descricao) VALUES
        (N'UN', N'Unidade'),
        (N'PAR', N'Par'),
        (N'M', N'Metro'),
        (N'CX', N'Caixa'),
        (N'KG', N'Quilograma'),
        (N'L', N'Litro'),
        (N'PC', N'Peça');
    PRINT N'Tabela dbo.UnidadeMedida criada e populada.';
END
GO

-- 2.2 Localização no Armazém (Normalização de Material.localizacaoArmazem)
-- Separado por: tipoLocal (ex: Prateleira), especificacao (ex: A), posicaoNumero (ex: 03)
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = N'LocalizacaoArmazem' AND schema_id = SCHEMA_ID(N'dbo'))
BEGIN
    CREATE TABLE dbo.LocalizacaoArmazem (
        idLocalizacaoArmazem INT IDENTITY(1,1) NOT NULL,
        tipoLocal NVARCHAR(50) NOT NULL,       -- 'Prateleira', 'Armário', 'Gaveta', 'Área'
        especificacao NVARCHAR(50) NOT NULL,   -- 'A', 'B', 'C', 'D'
        posicaoNumero NVARCHAR(20) NOT NULL,   -- '1', '01', '02', '03', '04'
        codigoCompleto NVARCHAR(100) NOT NULL, -- 'Prateleira A-03'
        descricao NVARCHAR(150) NULL,
        ativo BIT NOT NULL CONSTRAINT DF_LocalizacaoArmazem_Ativo DEFAULT (1),
        dataCadastro DATETIME2(0) NOT NULL CONSTRAINT DF_LocalizacaoArmazem_Data DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_LocalizacaoArmazem PRIMARY KEY CLUSTERED (idLocalizacaoArmazem ASC),
        CONSTRAINT UQ_LocalizacaoArmazem_Composicao UNIQUE NONCLUSTERED (tipoLocal ASC, especificacao ASC, posicaoNumero ASC)
    );
    PRINT N'Tabela dbo.LocalizacaoArmazem criada.';
END
GO

-- 2.3 Posto de Trabalho (Normalização de Tarefa.localizacaoPosto)
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = N'PostoTrabalho' AND schema_id = SCHEMA_ID(N'dbo'))
BEGIN
    CREATE TABLE dbo.PostoTrabalho (
        idPostoTrabalho INT IDENTITY(1,1) NOT NULL,
        idEmpresa INT NOT NULL CONSTRAINT DF_PostoTrabalho_Empresa DEFAULT (1),
        codigoPosto NVARCHAR(30) NOT NULL,
        nomePosto NVARCHAR(100) NOT NULL,
        setor NVARCHAR(80) NULL,
        descricao NVARCHAR(255) NULL,
        ativo BIT NOT NULL CONSTRAINT DF_PostoTrabalho_Ativo DEFAULT (1),
        dataCadastro DATETIME2(0) NOT NULL CONSTRAINT DF_PostoTrabalho_Data DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_PostoTrabalho PRIMARY KEY CLUSTERED (idPostoTrabalho ASC),
        CONSTRAINT UQ_PostoTrabalho_Codigo UNIQUE NONCLUSTERED (idEmpresa ASC, codigoPosto ASC),
        CONSTRAINT UQ_PostoTrabalho_Nome UNIQUE NONCLUSTERED (idEmpresa ASC, nomePosto ASC),
        CONSTRAINT FK_PostoTrabalho_Empresa FOREIGN KEY (idEmpresa) REFERENCES dbo.Empresa(idEmpresa)
    );

    INSERT INTO dbo.PostoTrabalho (idEmpresa, codigoPosto, nomePosto, setor, descricao) VALUES
        (1, N'POSTO-01', N'Bancada de Produção', N'Produção', N'Bancada principal de montagem, ajustes e soldagem'),
        (1, N'POSTO-02', N'Galpão 3 - Setor Solda', N'Solda Pesada', N'Área industrial para soldagem de vigas estruturais'),
        (1, N'POSTO-03', N'Bancada de Testes e Calibração', N'Qualidade', N'Inspeção dimensional e ensaios não destrutivos');
    PRINT N'Tabela dbo.PostoTrabalho criada e populada.';
END
GO

-- 2.4 Status de Solicitação de Acesso (Normalização de SolicitacaoAcesso.status)
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = N'StatusSolicitacaoAcesso' AND schema_id = SCHEMA_ID(N'dbo'))
BEGIN
    CREATE TABLE dbo.StatusSolicitacaoAcesso (
        idStatus INT NOT NULL,
        codigoStatus NVARCHAR(20) NOT NULL,
        nomeStatus NVARCHAR(50) NOT NULL,
        CONSTRAINT PK_StatusSolicitacaoAcesso PRIMARY KEY CLUSTERED (idStatus ASC),
        CONSTRAINT UQ_StatusSolicitacaoAcesso_Codigo UNIQUE NONCLUSTERED (codigoStatus ASC)
    );

    INSERT INTO dbo.StatusSolicitacaoAcesso (idStatus, codigoStatus, nomeStatus) VALUES
        (1, N'pending', N'Pendente'),
        (2, N'approved', N'Aprovada'),
        (3, N'rejected', N'Rejeitada');
    PRINT N'Tabela dbo.StatusSolicitacaoAcesso criada e populada.';
END
GO


/* =========================================================================================
   PARTE 3: MIGRAÇÃO E VINCULAÇÃO DE CHAVES ESTRANGEIRAS
   ========================================================================================= */
PRINT N'Aplicando colunas normalizadas e migrando dados existentes...';

-- 3.1 Vincular UnidadeMedida em Material
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.Material') AND name = N'idUnidadeMedida')
BEGIN
    ALTER TABLE dbo.Material ADD idUnidadeMedida INT NULL;
    ALTER TABLE dbo.Material ADD CONSTRAINT FK_Material_UnidadeMedida 
        FOREIGN KEY (idUnidadeMedida) REFERENCES dbo.UnidadeMedida(idUnidadeMedida);
END
GO

UPDATE m
SET idUnidadeMedida = u.idUnidadeMedida
FROM dbo.Material m
INNER JOIN dbo.UnidadeMedida u ON (
    (m.unidade IN (N'un', N'unidades') AND u.sigla = N'UN') OR
    (m.unidade IN (N'pares', N'par') AND u.sigla = N'PAR') OR
    (m.unidade IN (N'metros', N'm', N'metro') AND u.sigla = N'M') OR
    (m.unidade IN (N'caixas', N'cx', N'caixa') AND u.sigla = N'CX') OR
    (m.unidade IN (N'kg', N'quilos', N'quilogramas') AND u.sigla = N'KG')
);
GO

-- 3.2 Migrar localizações existentes para dbo.LocalizacaoArmazem e vincular a Material
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.Material') AND name = N'idLocalizacaoArmazem')
BEGIN
    ALTER TABLE dbo.Material ADD idLocalizacaoArmazem INT NULL;
    ALTER TABLE dbo.Material ADD CONSTRAINT FK_Material_LocalizacaoArmazem 
        FOREIGN KEY (idLocalizacaoArmazem) REFERENCES dbo.LocalizacaoArmazem(idLocalizacaoArmazem);
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.LocalizacaoArmazem WHERE tipoLocal = N'Prateleira' AND especificacao = N'A' AND posicaoNumero = N'01')
    INSERT INTO dbo.LocalizacaoArmazem (tipoLocal, especificacao, posicaoNumero, codigoCompleto, descricao)
    VALUES (N'Prateleira', N'A', N'01', N'Prateleira A-01', N'Prateleira metálica setor A, nível 01');

IF NOT EXISTS (SELECT 1 FROM dbo.LocalizacaoArmazem WHERE tipoLocal = N'Prateleira' AND especificacao = N'A' AND posicaoNumero = N'03')
    INSERT INTO dbo.LocalizacaoArmazem (tipoLocal, especificacao, posicaoNumero, codigoCompleto, descricao)
    VALUES (N'Prateleira', N'A', N'03', N'Prateleira A-03', N'Prateleira metálica setor A, nível 03');

IF NOT EXISTS (SELECT 1 FROM dbo.LocalizacaoArmazem WHERE tipoLocal = N'Armário' AND especificacao = N'B' AND posicaoNumero = N'01')
    INSERT INTO dbo.LocalizacaoArmazem (tipoLocal, especificacao, posicaoNumero, codigoCompleto, descricao)
    VALUES (N'Armário', N'B', N'01', N'Armário B-01', N'Armário fechado setor B, prateleira 01');

IF NOT EXISTS (SELECT 1 FROM dbo.LocalizacaoArmazem WHERE tipoLocal = N'Armário' AND especificacao = N'B' AND posicaoNumero = N'02')
    INSERT INTO dbo.LocalizacaoArmazem (tipoLocal, especificacao, posicaoNumero, codigoCompleto, descricao)
    VALUES (N'Armário', N'B', N'02', N'Armário B-02', N'Armário fechado setor B, prateleira 02');

IF NOT EXISTS (SELECT 1 FROM dbo.LocalizacaoArmazem WHERE tipoLocal = N'Área' AND especificacao = N'C' AND posicaoNumero = N'01')
    INSERT INTO dbo.LocalizacaoArmazem (tipoLocal, especificacao, posicaoNumero, codigoCompleto, descricao)
    VALUES (N'Área', N'C', N'01', N'Área C-01', N'Demarcação de piso setor C para perfis e tubos');

IF NOT EXISTS (SELECT 1 FROM dbo.LocalizacaoArmazem WHERE tipoLocal = N'Gaveta' AND especificacao = N'D' AND posicaoNumero = N'04')
    INSERT INTO dbo.LocalizacaoArmazem (tipoLocal, especificacao, posicaoNumero, codigoCompleto, descricao)
    VALUES (N'Gaveta', N'D', N'04', N'Gaveta D-04', N'Gaveteiro de miudezas e fixadores D, gaveta 04');
GO

UPDATE m
SET idLocalizacaoArmazem = loc.idLocalizacaoArmazem
FROM dbo.Material m
INNER JOIN dbo.LocalizacaoArmazem loc ON (
    (m.localizacaoArmazem LIKE N'%Prateleira%A%1%' AND loc.codigoCompleto = N'Prateleira A-01') OR
    (m.localizacaoArmazem LIKE N'%Prateleira%A%3%' AND loc.codigoCompleto = N'Prateleira A-03') OR
    (m.localizacaoArmazem LIKE N'%Arm%rio%B%1%' AND loc.codigoCompleto = N'Armário B-01') OR
    (m.localizacaoArmazem LIKE N'%Arm%rio%B%2%' AND loc.codigoCompleto = N'Armário B-02') OR
    (m.localizacaoArmazem LIKE N'%rea%C%1%' AND loc.codigoCompleto = N'Área C-01') OR
    (m.localizacaoArmazem LIKE N'%Gaveta%D%4%' AND loc.codigoCompleto = N'Gaveta D-04')
);
GO

-- 3.3 Vincular PostoTrabalho em Tarefa
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.Tarefa') AND name = N'idPostoTrabalho')
BEGIN
    ALTER TABLE dbo.Tarefa ADD idPostoTrabalho INT NULL;
    ALTER TABLE dbo.Tarefa ADD CONSTRAINT FK_Tarefa_PostoTrabalho 
        FOREIGN KEY (idPostoTrabalho) REFERENCES dbo.PostoTrabalho(idPostoTrabalho);
END
GO

UPDATE t
SET idPostoTrabalho = p.idPostoTrabalho
FROM dbo.Tarefa t
INNER JOIN dbo.PostoTrabalho p ON (
    (t.localizacaoPosto LIKE N'%Bancada%' AND p.codigoPosto = N'POSTO-01') OR
    (t.localizacaoPosto LIKE N'%Galp%' AND p.codigoPosto = N'POSTO-02')
);
GO

-- 3.4 Vincular StatusSolicitacaoAcesso em SolicitacaoAcesso
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.SolicitacaoAcesso') AND name = N'idStatus')
BEGIN
    ALTER TABLE dbo.SolicitacaoAcesso ADD idStatus INT NULL;
    ALTER TABLE dbo.SolicitacaoAcesso ADD CONSTRAINT FK_SolicitacaoAcesso_Status 
        FOREIGN KEY (idStatus) REFERENCES dbo.StatusSolicitacaoAcesso(idStatus);
END
GO

UPDATE sa
SET idStatus = s.idStatus
FROM dbo.SolicitacaoAcesso sa
INNER JOIN dbo.StatusSolicitacaoAcesso s ON s.codigoStatus = sa.status;
GO


/* =========================================================================================
   PARTE 4: TRIGGERS (INTEGRIDADE AUTOMÁTICA E SINCRONIZAÇÃO)
   ========================================================================================= */
PRINT N'Criando e atualizando Triggers...';
GO
SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- 4.1 TRIGGER: Criação Automática de Conta de Usuário ao Inserir Funcionário
CREATE OR ALTER TRIGGER dbo.trg_Funcionario_CriarContaUsuario
ON dbo.Funcionario
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.Usuario (
        idEmpresa,
        idFuncionario,
        nome,
        email,
        senhaHash,
        idPerfil,
        ativo,
        dataCadastro
    )
    SELECT 
        i.idEmpresa,
        i.idFuncionario,
        i.nome,
        i.email,
        N'$2a$10$3RHCbJMutZz.Y3/zCYerIuUl5jgkKFIck8elEVHv2MswIVRPZ8.XW',
        2, -- 2 = Funcionário Operacional
        i.ativo,
        SYSDATETIME()
    FROM inserted i
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Usuario u 
        WHERE u.idFuncionario = i.idFuncionario OR u.email = i.email
    );

    INSERT INTO dbo.UsuarioPreferencia (idUsuario, chave, valor)
    SELECT u.idUsuario, N'theme', N'light'
    FROM dbo.Usuario u
    INNER JOIN inserted i ON u.idFuncionario = i.idFuncionario
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.UsuarioPreferencia up 
        WHERE up.idUsuario = u.idUsuario AND up.chave = N'theme'
    );
END;
GO

-- 4.2 TRIGGER: Sincronização Automática entre Funcionário e Conta de Usuário
CREATE OR ALTER TRIGGER dbo.trg_Funcionario_SincronizarUsuario
ON dbo.Funcionario
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF UPDATE(nome) OR UPDATE(email) OR UPDATE(ativo)
    BEGIN
        UPDATE u
        SET u.nome = i.nome,
            u.email = i.email,
            u.ativo = i.ativo
        FROM dbo.Usuario u
        INNER JOIN inserted i ON u.idFuncionario = i.idFuncionario;
    END
END;
GO

-- 4.3 TRIGGER: Sincronização Bidirecional de Unidade e Localização em Material
CREATE OR ALTER TRIGGER dbo.trg_Material_SincronizarNormalizacao
ON dbo.Material
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE m
    SET m.unidade = u.sigla
    FROM dbo.Material m
    INNER JOIN inserted i ON m.idMaterial = i.idMaterial
    INNER JOIN dbo.UnidadeMedida u ON m.idUnidadeMedida = u.idUnidadeMedida
    WHERE m.idUnidadeMedida IS NOT NULL AND (m.unidade IS NULL OR m.unidade <> u.sigla);

    UPDATE m
    SET m.localizacaoArmazem = loc.codigoCompleto
    FROM dbo.Material m
    INNER JOIN inserted i ON m.idMaterial = i.idMaterial
    INNER JOIN dbo.LocalizacaoArmazem loc ON m.idLocalizacaoArmazem = loc.idLocalizacaoArmazem
    WHERE m.idLocalizacaoArmazem IS NOT NULL AND (m.localizacaoArmazem IS NULL OR m.localizacaoArmazem <> loc.codigoCompleto);
END;
GO

-- 4.4 TRIGGER: Sincronização de Posto de Trabalho em Tarefa
CREATE OR ALTER TRIGGER dbo.trg_Tarefa_SincronizarPosto
ON dbo.Tarefa
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE t
    SET t.localizacaoPosto = p.nomePosto
    FROM dbo.Tarefa t
    INNER JOIN inserted i ON t.idTarefa = i.idTarefa
    INNER JOIN dbo.PostoTrabalho p ON t.idPostoTrabalho = p.idPostoTrabalho
    WHERE t.idPostoTrabalho IS NOT NULL AND (t.localizacaoPosto IS NULL OR t.localizacaoPosto <> p.nomePosto);
END;
GO


/* =========================================================================================
   PARTE 5: STORED PROCEDURES PARA REGRAS DE NEGÓCIO E CRUD
   ========================================================================================= */
PRINT N'Criando Stored Procedures de regras de negócio...';
GO
SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- 5.1 PROCEDURE: Desativação Segura de Funcionário
CREATE OR ALTER PROCEDURE dbo.sp_DesativarFuncionario
    @idFuncionario INT,
    @motivo NVARCHAR(255) = NULL,
    @ator NVARCHAR(100) = N'SISTEMA'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        IF NOT EXISTS (SELECT 1 FROM dbo.Funcionario WHERE idFuncionario = @idFuncionario)
            THROW 51000, N'Funcionário não encontrado.', 1;

        IF EXISTS (
            SELECT 1 FROM dbo.Tarefa 
            WHERE idFuncionario = @idFuncionario AND idStatus NOT IN (8, 10)
        )
        BEGIN
            THROW 51001, N'Não é possível desativar o funcionário pois existem tarefas em andamento vinculadas a ele. Reatribua ou conclua as tarefas antes.', 1;
        END

        EXEC sp_set_session_context 'UserName', @ator;

        UPDATE dbo.Funcionario SET ativo = 0 WHERE idFuncionario = @idFuncionario;
        UPDATE dbo.Usuario SET ativo = 0 WHERE idFuncionario = @idFuncionario;

        UPDATE dbo.Dispositivo
        SET idFuncionarioVinculado = NULL
        WHERE idFuncionarioVinculado = @idFuncionario;

        DECLARE @nomeFuncionario NVARCHAR(120);
        SELECT @nomeFuncionario = nome FROM dbo.Funcionario WHERE idFuncionario = @idFuncionario;

        INSERT INTO dbo.LogAuditoria (
            idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, 
            entidade, idRegistroAfetado, detalhes, registradoEm
        )
        VALUES (
            1, @ator, 1, 
            CONCAT(N'Desativação de funcionário: ', @nomeFuncionario),
            N'UPDATE', N'Funcionario', CAST(@idFuncionario AS NVARCHAR(50)),
            ISNULL(@motivo, N'Funcionário desativado com sucesso via rotina do sistema.'),
            SYSDATETIME()
        );

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

-- 5.2 PROCEDURE: Reativação de Funcionário
CREATE OR ALTER PROCEDURE dbo.sp_ReativarFuncionario
    @idFuncionario INT,
    @ator NVARCHAR(100) = N'SISTEMA'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        IF NOT EXISTS (SELECT 1 FROM dbo.Funcionario WHERE idFuncionario = @idFuncionario)
            THROW 51000, N'Funcionário não encontrado.', 1;

        EXEC sp_set_session_context 'UserName', @ator;

        UPDATE dbo.Funcionario SET ativo = 1 WHERE idFuncionario = @idFuncionario;
        UPDATE dbo.Usuario SET ativo = 1 WHERE idFuncionario = @idFuncionario;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

-- 5.3 PROCEDURE: Inserção de Material (com normalização de Unidade e Localização)
CREATE OR ALTER PROCEDURE dbo.sp_InserirMaterial
    @idEmpresa INT = 1,
    @codigoMaterial NVARCHAR(30) = NULL,
    @nome NVARCHAR(120),
    @siglaUnidade NVARCHAR(10),
    @saldoEstoque INT,
    @estoqueMinimo INT,
    @tipoLocal NVARCHAR(50),
    @especificacao NVARCHAR(50),
    @posicaoNumero NVARCHAR(20),
    @ator NVARCHAR(100) = N'SISTEMA',
    @idMaterialGerado INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        IF @saldoEstoque < 0 OR @estoqueMinimo < 0
            THROW 52001, N'Saldo de estoque e estoque mínimo não podem ser negativos.', 1;

        DECLARE @idUnidade INT;
        SELECT @idUnidade = idUnidadeMedida FROM dbo.UnidadeMedida WHERE sigla = @siglaUnidade;
        IF @idUnidade IS NULL
        BEGIN
            INSERT INTO dbo.UnidadeMedida (sigla, descricao) VALUES (@siglaUnidade, @siglaUnidade);
            SET @idUnidade = SCOPE_IDENTITY();
        END

        DECLARE @idLocal INT;
        DECLARE @codigoLocCompleto NVARCHAR(100) = CONCAT(@tipoLocal, N' ', @especificacao, N'-', @posicaoNumero);
        SELECT @idLocal = idLocalizacaoArmazem FROM dbo.LocalizacaoArmazem 
        WHERE tipoLocal = @tipoLocal AND especificacao = @especificacao AND posicaoNumero = @posicaoNumero;

        IF @idLocal IS NULL
        BEGIN
            INSERT INTO dbo.LocalizacaoArmazem (tipoLocal, especificacao, posicaoNumero, codigoCompleto)
            VALUES (@tipoLocal, @especificacao, @posicaoNumero, @codigoLocCompleto);
            SET @idLocal = SCOPE_IDENTITY();
        END

        IF @codigoMaterial IS NULL OR LTRIM(RTRIM(@codigoMaterial)) = ''
        BEGIN
            DECLARE @proxNum INT;
            SELECT @proxNum = ISNULL(MAX(idMaterial), 0) + 1 FROM dbo.Material;
            SET @codigoMaterial = 'MAT-' + RIGHT('000' + CAST(@proxNum AS VARCHAR(10)), 3);
        END

        EXEC sp_set_session_context 'UserName', @ator;

        INSERT INTO dbo.Material (
            idEmpresa, codigoMaterial, nome, unidade, saldoEstoque, 
            estoqueMinimo, localizacaoArmazem, dataCadastro, 
            idUnidadeMedida, idLocalizacaoArmazem
        )
        VALUES (
            @idEmpresa, @codigoMaterial, @nome, @siglaUnidade, @saldoEstoque,
            @estoqueMinimo, @codigoLocCompleto, SYSDATETIME(),
            @idUnidade, @idLocal
        );

        SET @idMaterialGerado = SCOPE_IDENTITY();

        COMMIT TRANSACTION;
        SELECT @idMaterialGerado AS idMaterial, @codigoMaterial AS codigoMaterial;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

-- 5.4 PROCEDURE: Atualização de Material
CREATE OR ALTER PROCEDURE dbo.sp_AtualizarMaterial
    @idMaterial INT,
    @nome NVARCHAR(120) = NULL,
    @siglaUnidade NVARCHAR(10) = NULL,
    @saldoEstoque INT = NULL,
    @estoqueMinimo INT = NULL,
    @tipoLocal NVARCHAR(50) = NULL,
    @especificacao NVARCHAR(50) = NULL,
    @posicaoNumero NVARCHAR(20) = NULL,
    @ator NVARCHAR(100) = N'SISTEMA'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        IF NOT EXISTS (SELECT 1 FROM dbo.Material WHERE idMaterial = @idMaterial)
            THROW 52000, N'Material não encontrado.', 1;

        DECLARE @idUnidade INT = NULL;
        IF @siglaUnidade IS NOT NULL
        BEGIN
            SELECT @idUnidade = idUnidadeMedida FROM dbo.UnidadeMedida WHERE sigla = @siglaUnidade;
            IF @idUnidade IS NULL
            BEGIN
                INSERT INTO dbo.UnidadeMedida (sigla, descricao) VALUES (@siglaUnidade, @siglaUnidade);
                SET @idUnidade = SCOPE_IDENTITY();
            END
        END

        DECLARE @idLocal INT = NULL;
        DECLARE @codigoLocCompleto NVARCHAR(100) = NULL;
        IF @tipoLocal IS NOT NULL AND @especificacao IS NOT NULL AND @posicaoNumero IS NOT NULL
        BEGIN
            SET @codigoLocCompleto = CONCAT(@tipoLocal, N' ', @especificacao, N'-', @posicaoNumero);
            SELECT @idLocal = idLocalizacaoArmazem FROM dbo.LocalizacaoArmazem 
            WHERE tipoLocal = @tipoLocal AND especificacao = @especificacao AND posicaoNumero = @posicaoNumero;

            IF @idLocal IS NULL
            BEGIN
                INSERT INTO dbo.LocalizacaoArmazem (tipoLocal, especificacao, posicaoNumero, codigoCompleto)
                VALUES (@tipoLocal, @especificacao, @posicaoNumero, @codigoLocCompleto);
                SET @idLocal = SCOPE_IDENTITY();
            END
        END

        EXEC sp_set_session_context 'UserName', @ator;

        UPDATE dbo.Material
        SET nome = ISNULL(@nome, nome),
            idUnidadeMedida = ISNULL(@idUnidade, idUnidadeMedida),
            unidade = ISNULL(@siglaUnidade, unidade),
            saldoEstoque = ISNULL(@saldoEstoque, saldoEstoque),
            estoqueMinimo = ISNULL(@estoqueMinimo, estoqueMinimo),
            idLocalizacaoArmazem = ISNULL(@idLocal, idLocalizacaoArmazem),
            localizacaoArmazem = ISNULL(@codigoLocCompleto, localizacaoArmazem)
        WHERE idMaterial = @idMaterial;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

-- 5.5 PROCEDURE: Movimentação de Estoque (Entrada ou Consumo)
CREATE OR ALTER PROCEDURE dbo.sp_MovimentarEstoqueMaterial
    @idMaterial INT,
    @quantidade INT, -- Positivo = Entrada, Negativo = Consumo/Saída
    @tipoMovimentacao NVARCHAR(30), -- 'ENTRADA', 'CONSUMO', 'AJUSTE'
    @observacao NVARCHAR(255) = NULL,
    @ator NVARCHAR(100) = N'SISTEMA'
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @saldoAtual INT;
        SELECT @saldoAtual = saldoEstoque FROM dbo.Material WHERE idMaterial = @idMaterial;

        IF @saldoAtual IS NULL
            THROW 52000, N'Material não encontrado.', 1;

        IF (@saldoAtual + @quantidade) < 0
            THROW 52002, N'Saldo insuficiente para esta saída de material.', 1;

        EXEC sp_set_session_context 'UserName', @ator;

        UPDATE dbo.Material
        SET saldoEstoque = saldoEstoque + @quantidade
        WHERE idMaterial = @idMaterial;

        INSERT INTO dbo.LogAuditoria (
            idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, 
            entidade, idRegistroAfetado, detalhes, registradoEm
        )
        VALUES (
            1, @ator, 2, 
            CONCAT(N'Movimentação de estoque (', @tipoMovimentacao, N'): Material ID ', @idMaterial),
            N'UPDATE', N'Material', CAST(@idMaterial AS NVARCHAR(50)),
            CONCAT(N'Qtd: ', @quantidade, N'. Saldo anterior: ', @saldoAtual, N', novo saldo: ', (@saldoAtual + @quantidade), N'. Obs: ', ISNULL(@observacao, N'N/A')),
            SYSDATETIME()
        );

        COMMIT TRANSACTION;
        SELECT (@saldoAtual + @quantidade) AS NovoSaldo;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

-- 5.6 PROCEDURE: Criação de Tarefa com Posto de Trabalho e Auditoria
CREATE OR ALTER PROCEDURE dbo.sp_CriarTarefa
    @idEmpresa INT = 1,
    @codigoTarefa NVARCHAR(30) = NULL,
    @titulo NVARCHAR(150),
    @descricao NVARCHAR(MAX),
    @idFuncionario INT,
    @idDispositivo INT = NULL,
    @idPrioridade INT = 2,
    @dataProgramada DATE,
    @horaInicioPrevista TIME(0),
    @horaFimPrevista TIME(0) = NULL,
    @idPostoTrabalho INT = NULL,
    @localizacaoPostoFallback NVARCHAR(100) = NULL,
    @ator NVARCHAR(100) = N'SISTEMA',
    @idTarefaGerada INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        IF NOT EXISTS (SELECT 1 FROM dbo.Funcionario WHERE idFuncionario = @idFuncionario)
            THROW 53001, N'Funcionário responsável informado não existe.', 1;

        DECLARE @nomePostoCompleto NVARCHAR(100) = ISNULL(@localizacaoPostoFallback, N'Bancada de Produção');
        IF @idPostoTrabalho IS NOT NULL
        BEGIN
            SELECT @nomePostoCompleto = nomePosto FROM dbo.PostoTrabalho WHERE idPostoTrabalho = @idPostoTrabalho;
        END
        ELSE
        BEGIN
            SELECT TOP 1 @idPostoTrabalho = idPostoTrabalho, @nomePostoCompleto = nomePosto 
            FROM dbo.PostoTrabalho WHERE nomePosto = @nomePostoCompleto;
        END

        IF @codigoTarefa IS NULL OR LTRIM(RTRIM(@codigoTarefa)) = ''
        BEGIN
            DECLARE @proxNum INT;
            SELECT @proxNum = ISNULL(MAX(idTarefa), 0) + 1 FROM dbo.Tarefa;
            SET @codigoTarefa = 'TAR-' + RIGHT('000' + CAST(@proxNum AS VARCHAR(10)), 3);
        END

        EXEC sp_set_session_context 'UserName', @ator;

        INSERT INTO dbo.Tarefa (
            idEmpresa, codigoTarefa, titulo, descricao, idFuncionario, 
            idDispositivo, idPrioridade, idStatus, dataProgramada, 
            horaInicioPrevista, horaFimPrevista, localizacaoPosto, 
            tempoDecorridoMs, dataCriacao, idPostoTrabalho
        )
        VALUES (
            @idEmpresa, @codigoTarefa, @titulo, @descricao, @idFuncionario,
            @idDispositivo, @idPrioridade, 1,
            @dataProgramada, @horaInicioPrevista, @horaFimPrevista, @nomePostoCompleto,
            0, SYSDATETIME(), @idPostoTrabalho
        );

        SET @idTarefaGerada = SCOPE_IDENTITY();

        INSERT INTO dbo.HistoricoTarefa (idTarefa, origemAcao, statusAnterior, statusNovo, descricaoAcao, registradoEm)
        VALUES (@idTarefaGerada, @ator, NULL, 1, N'Tarefa criada e programada no sistema', SYSDATETIME());

        COMMIT TRANSACTION;
        SELECT @idTarefaGerada AS idTarefa, @codigoTarefa AS codigoTarefa;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

-- 5.7 PROCEDURE: Atualização de Status da Tarefa (com timestamps automáticos)
CREATE OR ALTER PROCEDURE dbo.sp_AtualizarStatusTarefa
    @idTarefa INT,
    @novoStatus INT,
    @origemAcao NVARCHAR(50) = N'ESP32 (ESP32-PLANIT-01)',
    @descricaoAcao NVARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @statusAnterior INT;
        DECLARE @tempoDecorridoAtual BIGINT;
        SELECT @statusAnterior = idStatus, @tempoDecorridoAtual = tempoDecorridoMs 
        FROM dbo.Tarefa WHERE idTarefa = @idTarefa;

        IF @statusAnterior IS NULL
            THROW 53000, N'Tarefa não encontrada.', 1;

        EXEC sp_set_session_context 'UserName', @origemAcao;

        IF @novoStatus IN (5) AND @statusAnterior NOT IN (5, 6) -- 5 = DOING / INICIADA
        BEGIN
            UPDATE dbo.Tarefa
            SET idStatus = @novoStatus,
                iniciadoEm = ISNULL(iniciadoEm, SYSDATETIME())
            WHERE idTarefa = @idTarefa;
        END
        ELSE IF @novoStatus IN (8) -- 8 = COMPLETED / CONCLUÍDA
        BEGIN
            UPDATE dbo.Tarefa
            SET idStatus = @novoStatus,
                concluidoEm = SYSDATETIME()
            WHERE idTarefa = @idTarefa;
        END
        ELSE
        BEGIN
            UPDATE dbo.Tarefa
            SET idStatus = @novoStatus
            WHERE idTarefa = @idTarefa;
        END

        INSERT INTO dbo.HistoricoTarefa (idTarefa, origemAcao, statusAnterior, statusNovo, descricaoAcao, registradoEm)
        VALUES (
            @idTarefa, 
            @origemAcao, 
            @statusAnterior, 
            @novoStatus, 
            ISNULL(@descricaoAcao, CONCAT(N'Status alterado de ', @statusAnterior, N' para ', @novoStatus)), 
            SYSDATETIME()
        );

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

-- 5.8 PROCEDURE: Aprovação de Solicitação de Acesso (Cria Funcionário + Usuário via Trigger)
CREATE OR ALTER PROCEDURE dbo.sp_AprovarSolicitacaoAcesso
    @idSolicitacaoAcesso INT,
    @ator NVARCHAR(100) = N'SISTEMA',
    @idFuncionarioCriado INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @nome NVARCHAR(120), @email NVARCHAR(150), @telefone NVARCHAR(25);
        DECLARE @idCargo INT, @idDep INT, @idEmp INT;

        SELECT 
            @nome = nome, @email = email, @telefone = telefone, 
            @idCargo = idCargo, @idDep = idDepartamento, @idEmp = idEmpresa
        FROM dbo.SolicitacaoAcesso
        WHERE idSolicitacaoAcesso = @idSolicitacaoAcesso AND status = N'pending';

        IF @nome IS NULL
            THROW 54000, N'Solicitação de acesso não encontrada ou já processada.', 1;

        EXEC sp_set_session_context 'UserName', @ator;

        DECLARE @matricula NVARCHAR(20);
        DECLARE @proxNum INT;
        SELECT @proxNum = ISNULL(MAX(idFuncionario), 0) + 1 FROM dbo.Funcionario;
        SET @matricula = 'FUN-' + RIGHT('000' + CAST(@proxNum AS VARCHAR(10)), 3);

        -- Inserir funcionário (o Trigger trg_Funcionario_CriarContaUsuario criará a conta de usuário automaticamente!)
        INSERT INTO dbo.Funcionario (
            idEmpresa, codigoMatricula, nome, idCargo, idDepartamento, 
            email, telefone, ativo, dataCadastro
        )
        VALUES (
            @idEmp, @matricula, @nome, @idCargo, @idDep, 
            @email, @telefone, 1, SYSDATETIME()
        );

        SET @idFuncionarioCriado = SCOPE_IDENTITY();

        UPDATE dbo.SolicitacaoAcesso
        SET status = N'approved', idStatus = 2
        WHERE idSolicitacaoAcesso = @idSolicitacaoAcesso;

        COMMIT TRANSACTION;
        SELECT @idFuncionarioCriado AS idFuncionario, @matricula AS Matricula;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

-- 5.9 PROCEDURE: Fila de Tarefas Ativas para Transmissão ao ESP32
CREATE OR ALTER PROCEDURE dbo.sp_ListarTarefasParaESP32
AS
BEGIN
    SET NOCOUNT ON;
    SELECT t.*
    FROM dbo.Tarefa t
    WHERE t.idStatus NOT IN (8, 9, 10) -- 8=COMPLETED, 9=FAILED, 10=CANCELLED
    ORDER BY t.idPrioridade DESC, t.dataProgramada ASC, t.horaInicioPrevista ASC;
END;
GO

-- 5.10 PROCEDURE: Métricas Operacionais de Tarefas e Dispositivo
CREATE OR ALTER PROCEDURE dbo.sp_ObterMetricasDispositivo
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        CAST(COUNT(CASE WHEN idStatus NOT IN (8, 9, 10) THEN 1 END) AS BIGINT) AS tarefasPendentes,
        CAST(COUNT(CASE WHEN idStatus = 8 THEN 1 END) AS BIGINT) AS tarefasProcessadas
    FROM dbo.Tarefa;
END;
GO

-- 5.11 PROCEDURE: Registro de Conexão e Desconexão de Dispositivo ESP32
CREATE OR ALTER PROCEDURE dbo.sp_RegistrarConexaoESP32
    @codigoDispositivo NVARCHAR(50) = N'ESP32-PLANIT-01',
    @portaSerial NVARCHAR(50) = NULL,
    @estado NVARCHAR(20) = N'online'
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Dispositivo
    SET estadoConexao = @estado,
        portaSerial = CASE WHEN @estado = N'online' THEN @portaSerial ELSE NULL END,
        ultimaConexao = CASE WHEN @estado = N'online' THEN SYSDATETIME() ELSE ultimaConexao END,
        ultimaDesconexao = CASE WHEN @estado = N'offline' THEN SYSDATETIME() ELSE ultimaDesconexao END,
        ultimaSincronizacao = SYSDATETIME()
    WHERE codigoDispositivo = @codigoDispositivo;
END;
GO

-- 5.12 PROCEDURE: Atualização de Heartbeat/Última Comunicação do ESP32
CREATE OR ALTER PROCEDURE dbo.sp_AtualizarHeartbeatESP32
    @codigoDispositivo NVARCHAR(50) = N'ESP32-PLANIT-01'
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Dispositivo
    SET ultimaSincronizacao = SYSDATETIME()
    WHERE codigoDispositivo = @codigoDispositivo;
END;
GO

-- 5.13 PROCEDURE: Geração Atômica do Próximo Código de Negócio
CREATE OR ALTER PROCEDURE dbo.sp_GerarProximoCodigo
    @tabela NVARCHAR(50),
    @novoCodigo NVARCHAR(30) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @proximoId INT = 1;
    IF LOWER(@tabela) = 'tarefa'
    BEGIN
        SELECT @proximoId = ISNULL(MAX(idTarefa), 0) + 1 FROM dbo.Tarefa;
        SET @novoCodigo = 'TAR-' + RIGHT('000' + CAST(@proximoId AS VARCHAR(10)), 3);
    END
    ELSE IF LOWER(@tabela) = 'material'
    BEGIN
        SELECT @proximoId = ISNULL(MAX(idMaterial), 0) + 1 FROM dbo.Material;
        SET @novoCodigo = 'MAT-' + RIGHT('000' + CAST(@proximoId AS VARCHAR(10)), 3);
    END
    ELSE IF LOWER(@tabela) = 'funcionario'
    BEGIN
        SELECT @proximoId = ISNULL(MAX(idFuncionario), 0) + 1 FROM dbo.Funcionario;
        SET @novoCodigo = 'FUN-' + RIGHT('000' + CAST(@proximoId AS VARCHAR(10)), 3);
    END
    ELSE
    BEGIN
        SET @novoCodigo = 'COD-' + CAST(NEWID() AS VARCHAR(8));
    END
END;
GO

-- 5.14 PROCEDURE: Registro Direto de Log de Auditoria
CREATE OR ALTER PROCEDURE dbo.sp_RegistrarLogAuditoria
    @idEmpresa INT = 1,
    @atorIdentificador NVARCHAR(100),
    @idArea INT,
    @acao NVARCHAR(255),
    @tipoOperacao NVARCHAR(50),
    @entidade NVARCHAR(100),
    @idRegistroAfetado NVARCHAR(100),
    @detalhes NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.LogAuditoria (
        idEmpresa, atorIdentificador, idArea, acao, 
        tipoOperacao, entidade, idRegistroAfetado, 
        detalhes, registradoEm
    )
    VALUES (
        @idEmpresa, 
        ISNULL(@atorIdentificador, N'SISTEMA'), 
        @idArea, 
        @acao, 
        @tipoOperacao, 
        @entidade, 
        @idRegistroAfetado, 
        @detalhes, 
        SYSDATETIME()
    );
END;
GO

PRINT N'Script de migração, normalização, triggers e procedures concluído com êxito!';
GO
