-- V8__setup_planit_core_and_audit.sql
-- Configuração das tabelas base, migração de dados e triggers de auditoria

USE SoldMec;
GO

SET NOCOUNT ON;
GO

-- 1. Inserir lookup Empresa se não existir
IF NOT EXISTS (SELECT 1 FROM dbo.Empresa WHERE idEmpresa = 1)
BEGIN
    SET IDENTITY_INSERT dbo.Empresa ON;
    INSERT INTO dbo.Empresa (idEmpresa, nomeEmpresa, ativo, dataCadastro)
    VALUES (1, 'SoldMec LTDA', 1, SYSDATETIME());
    SET IDENTITY_INSERT dbo.Empresa OFF;
END
GO

-- 2. Lookup Departamento
IF NOT EXISTS (SELECT 1 FROM dbo.Departamento WHERE idEmpresa = 1 AND nomeDepartamento = 'Manutenção')
    INSERT INTO dbo.Departamento (idEmpresa, nomeDepartamento, ativo, dataCadastro) VALUES (1, 'Manutenção', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Departamento WHERE idEmpresa = 1 AND nomeDepartamento = 'Produção')
    INSERT INTO dbo.Departamento (idEmpresa, nomeDepartamento, ativo, dataCadastro) VALUES (1, 'Produção', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Departamento WHERE idEmpresa = 1 AND nomeDepartamento = 'Qualidade')
    INSERT INTO dbo.Departamento (idEmpresa, nomeDepartamento, ativo, dataCadastro) VALUES (1, 'Qualidade', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Departamento WHERE idEmpresa = 1 AND nomeDepartamento = 'Almoxarifado')
    INSERT INTO dbo.Departamento (idEmpresa, nomeDepartamento, ativo, dataCadastro) VALUES (1, 'Almoxarifado', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Departamento WHERE idEmpresa = 1 AND nomeDepartamento = 'Administração')
    INSERT INTO dbo.Departamento (idEmpresa, nomeDepartamento, ativo, dataCadastro) VALUES (1, 'Administração', 1, SYSDATETIME());
GO

-- 3. Lookup Cargo
IF NOT EXISTS (SELECT 1 FROM dbo.Cargo WHERE idEmpresa = 1 AND nomeCargo = 'Técnico de manutenção')
    INSERT INTO dbo.Cargo (idEmpresa, nomeCargo, ativo, dataCadastro) VALUES (1, 'Técnico de manutenção', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Cargo WHERE idEmpresa = 1 AND nomeCargo = 'Soldadora')
    INSERT INTO dbo.Cargo (idEmpresa, nomeCargo, ativo, dataCadastro) VALUES (1, 'Soldadora', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Cargo WHERE idEmpresa = 1 AND nomeCargo = 'Técnico de inspeção')
    INSERT INTO dbo.Cargo (idEmpresa, nomeCargo, ativo, dataCadastro) VALUES (1, 'Técnico de inspeção', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Cargo WHERE idEmpresa = 1 AND nomeCargo = 'Técnica de montagem')
    INSERT INTO dbo.Cargo (idEmpresa, nomeCargo, ativo, dataCadastro) VALUES (1, 'Técnica de montagem', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Cargo WHERE idEmpresa = 1 AND nomeCargo = 'Responsável por materiais')
    INSERT INTO dbo.Cargo (idEmpresa, nomeCargo, ativo, dataCadastro) VALUES (1, 'Responsável por materiais', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Cargo WHERE idEmpresa = 1 AND nomeCargo = 'Gestor')
    INSERT INTO dbo.Cargo (idEmpresa, nomeCargo, ativo, dataCadastro) VALUES (1, 'Gestor', 1, SYSDATETIME());
GO

-- 4. Lookup AreaAuditoria
IF NOT EXISTS (SELECT 1 FROM dbo.AreaAuditoria WHERE idAreaAuditoria = 1)
BEGIN
    SET IDENTITY_INSERT dbo.AreaAuditoria ON;
    INSERT INTO dbo.AreaAuditoria (idAreaAuditoria, nome) VALUES (1, 'Tarefas');
    INSERT INTO dbo.AreaAuditoria (idAreaAuditoria, nome) VALUES (2, 'Materiais');
    INSERT INTO dbo.AreaAuditoria (idAreaAuditoria, nome) VALUES (3, 'Funcionários');
    INSERT INTO dbo.AreaAuditoria (idAreaAuditoria, nome) VALUES (4, 'Dispositivos');
    INSERT INTO dbo.AreaAuditoria (idAreaAuditoria, nome) VALUES (5, 'Acessos');
    INSERT INTO dbo.AreaAuditoria (idAreaAuditoria, nome) VALUES (6, 'Perfil');
    INSERT INTO dbo.AreaAuditoria (idAreaAuditoria, nome) VALUES (7, 'Sistema');
    SET IDENTITY_INSERT dbo.AreaAuditoria OFF;
END
GO

-- 5. Lookup Prioridade
IF NOT EXISTS (SELECT 1 FROM dbo.Prioridade WHERE idPrioridade = 1)
BEGIN
    SET IDENTITY_INSERT dbo.Prioridade ON;
    INSERT INTO dbo.Prioridade (idPrioridade, nomePrioridade, descricao) VALUES (1, 'Baixa', 'Prioridade baixa');
    INSERT INTO dbo.Prioridade (idPrioridade, nomePrioridade, descricao) VALUES (2, 'Normal', 'Prioridade normal / padrão');
    INSERT INTO dbo.Prioridade (idPrioridade, nomePrioridade, descricao) VALUES (3, 'Alta', 'Prioridade alta / urgente');
    SET IDENTITY_INSERT dbo.Prioridade OFF;
END
GO

-- 6. Lookup StatusTarefa
IF NOT EXISTS (SELECT 1 FROM dbo.StatusTarefa WHERE idStatus = 1)
BEGIN
    SET IDENTITY_INSERT dbo.StatusTarefa ON;
    INSERT INTO dbo.StatusTarefa (idStatus, nomeStatus, descricao) VALUES (1, 'PENDING', 'Pendente de envio ao dispositivo');
    INSERT INTO dbo.StatusTarefa (idStatus, nomeStatus, descricao) VALUES (2, 'SENDING', 'Transmissão USB em andamento');
    INSERT INTO dbo.StatusTarefa (idStatus, nomeStatus, descricao) VALUES (3, 'SENT', 'Enviada pela porta serial');
    INSERT INTO dbo.StatusTarefa (idStatus, nomeStatus, descricao) VALUES (4, 'RECEIVED', 'Recebimento confirmado pelo ESP32 (ACK)');
    INSERT INTO dbo.StatusTarefa (idStatus, nomeStatus, descricao) VALUES (5, 'IN_PROGRESS', 'Execução iniciada pelo operador no ESP32');
    INSERT INTO dbo.StatusTarefa (idStatus, nomeStatus, descricao) VALUES (6, 'PAUSED', 'Execução pausada no ESP32');
    INSERT INTO dbo.StatusTarefa (idStatus, nomeStatus, descricao) VALUES (7, 'DEFERRED', 'Tarefa adiada no ESP32');
    INSERT INTO dbo.StatusTarefa (idStatus, nomeStatus, descricao) VALUES (8, 'COMPLETED', 'Tarefa concluída no ESP32');
    INSERT INTO dbo.StatusTarefa (idStatus, nomeStatus, descricao) VALUES (9, 'FAILED', 'Falha na comunicação ou execução');
    INSERT INTO dbo.StatusTarefa (idStatus, nomeStatus, descricao) VALUES (10, 'CANCELLED', 'Tarefa cancelada pelo usuário');
    SET IDENTITY_INSERT dbo.StatusTarefa OFF;
END
GO

-- 7. Adicionar colunas necessárias em Dispositivo
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Dispositivo') AND name = 'portaSerial')
    ALTER TABLE dbo.Dispositivo ADD portaSerial NVARCHAR(50) NULL;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Dispositivo') AND name = 'nomeDispositivo')
    ALTER TABLE dbo.Dispositivo ADD nomeDispositivo NVARCHAR(100) NULL;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Dispositivo') AND name = 'ultimaConexao')
    ALTER TABLE dbo.Dispositivo ADD ultimaConexao DATETIME2 NULL;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Dispositivo') AND name = 'ultimaDesconexao')
    ALTER TABLE dbo.Dispositivo ADD ultimaDesconexao DATETIME2 NULL;
GO

-- 8. Remover restrição UQ_Dispositivo_Funcionario se existir (pois o mesmo ESP32 único atende todos os funcionários)
IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UQ_Dispositivo_Funcionario' AND object_id = OBJECT_ID('dbo.Dispositivo'))
BEGIN
    ALTER TABLE dbo.Dispositivo DROP CONSTRAINT UQ_Dispositivo_Funcionario;
END
GO

-- 9. Registrar o ÚNICO dispositivo ESP32 físico
IF NOT EXISTS (SELECT 1 FROM dbo.Dispositivo WHERE codigoDispositivo = 'ESP32-PLANIT-01')
BEGIN
    INSERT INTO dbo.Dispositivo (
        idEmpresa,
        codigoDispositivo,
        nomeDispositivo,
        enderecoMac,
        idFuncionarioVinculado,
        estadoConexao,
        nivelBateria,
        versaoFirmware,
        enderecoIp,
        ultimaSincronizacao,
        dataCadastro
    ) VALUES (
        1,
        'ESP32-PLANIT-01',
        'ESP32 PlanIT (Físico USB)',
        NULL,
        NULL,
        'offline',
        100,
        '1.0.0-USB',
        NULL,
        NULL,
        SYSDATETIME()
    );
END
GO

-- 10. Adicionar colunas de controle de fila e ACK em Tarefa
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Tarefa') AND name = 'tentativasEnvio')
    ALTER TABLE dbo.Tarefa ADD tentativasEnvio INT NOT NULL DEFAULT 0;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Tarefa') AND name = 'ultimoEnvio')
    ALTER TABLE dbo.Tarefa ADD ultimoEnvio DATETIME2 NULL;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Tarefa') AND name = 'confirmadoEm')
    ALTER TABLE dbo.Tarefa ADD confirmadoEm DATETIME2 NULL;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Tarefa') AND name = 'mensagemErro')
    ALTER TABLE dbo.Tarefa ADD mensagemErro NVARCHAR(500) NULL;
GO

-- 11. Adicionar colunas estruturadas de auditoria em LogAuditoria
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.LogAuditoria') AND name = 'tipoOperacao')
    ALTER TABLE dbo.LogAuditoria ADD tipoOperacao NVARCHAR(50) NULL;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.LogAuditoria') AND name = 'entidade')
    ALTER TABLE dbo.LogAuditoria ADD entidade NVARCHAR(100) NULL;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.LogAuditoria') AND name = 'idRegistroAfetado')
    ALTER TABLE dbo.LogAuditoria ADD idRegistroAfetado NVARCHAR(100) NULL;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.LogAuditoria') AND name = 'valoresAnteriores')
    ALTER TABLE dbo.LogAuditoria ADD valoresAnteriores NVARCHAR(MAX) NULL;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.LogAuditoria') AND name = 'valoresPosteriores')
    ALTER TABLE dbo.LogAuditoria ADD valoresPosteriores NVARCHAR(MAX) NULL;
GO

-- 12. Migração inicial de Funcionários (Idempotente)
DECLARE @depManutencao INT = (SELECT TOP 1 idDepartamento FROM dbo.Departamento WHERE nomeDepartamento = 'Manutenção');
DECLARE @depProducao INT = (SELECT TOP 1 idDepartamento FROM dbo.Departamento WHERE nomeDepartamento = 'Produção');
DECLARE @depQualidade INT = (SELECT TOP 1 idDepartamento FROM dbo.Departamento WHERE nomeDepartamento = 'Qualidade');
DECLARE @depAlmoxarifado INT = (SELECT TOP 1 idDepartamento FROM dbo.Departamento WHERE nomeDepartamento = 'Almoxarifado');

DECLARE @cargoManutencao INT = (SELECT TOP 1 idCargo FROM dbo.Cargo WHERE nomeCargo = 'Técnico de manutenção');
DECLARE @cargoSoldadora INT = (SELECT TOP 1 idCargo FROM dbo.Cargo WHERE nomeCargo = 'Soldadora');
DECLARE @cargoInspecao INT = (SELECT TOP 1 idCargo FROM dbo.Cargo WHERE nomeCargo = 'Técnico de inspeção');
DECLARE @cargoMontagem INT = (SELECT TOP 1 idCargo FROM dbo.Cargo WHERE nomeCargo = 'Técnica de montagem');
DECLARE @cargoMateriais INT = (SELECT TOP 1 idCargo FROM dbo.Cargo WHERE nomeCargo = 'Responsável por materiais');

IF NOT EXISTS (SELECT 1 FROM dbo.Funcionario WHERE codigoMatricula = 'FUN-001')
    INSERT INTO dbo.Funcionario (idEmpresa, codigoMatricula, nome, idCargo, idDepartamento, email, telefone, corTema, ativo, dataCadastro)
    VALUES (1, 'FUN-001', 'Rafael Lima', @cargoManutencao, @depManutencao, 'rafael@example.com', '(11) 98765-4321', 'peach', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Funcionario WHERE codigoMatricula = 'FUN-002')
    INSERT INTO dbo.Funcionario (idEmpresa, codigoMatricula, nome, idCargo, idDepartamento, email, telefone, corTema, ativo, dataCadastro)
    VALUES (1, 'FUN-002', 'Ana Oliveira', @cargoSoldadora, @depProducao, 'ana@example.com', '(11) 98765-4322', 'lilac', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Funcionario WHERE codigoMatricula = 'FUN-003')
    INSERT INTO dbo.Funcionario (idEmpresa, codigoMatricula, nome, idCargo, idDepartamento, email, telefone, corTema, ativo, dataCadastro)
    VALUES (1, 'FUN-003', 'Lucas Santos', @cargoInspecao, @depQualidade, 'lucas@example.com', '(11) 98765-4323', 'mint', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Funcionario WHERE codigoMatricula = 'FUN-004')
    INSERT INTO dbo.Funcionario (idEmpresa, codigoMatricula, nome, idCargo, idDepartamento, email, telefone, corTema, ativo, dataCadastro)
    VALUES (1, 'FUN-004', 'Camila Souza', @cargoMontagem, @depProducao, 'camila@example.com', '(11) 98765-4324', 'sand', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Funcionario WHERE codigoMatricula = 'FUN-005')
    INSERT INTO dbo.Funcionario (idEmpresa, codigoMatricula, nome, idCargo, idDepartamento, email, telefone, corTema, ativo, dataCadastro)
    VALUES (1, 'FUN-005', 'Bruno Alves', @cargoMateriais, @depAlmoxarifado, 'bruno@example.com', '(11) 98765-4325', 'sky', 1, SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Funcionario WHERE codigoMatricula = 'FUN-006')
    INSERT INTO dbo.Funcionario (idEmpresa, codigoMatricula, nome, idCargo, idDepartamento, email, telefone, corTema, ativo, dataCadastro)
    VALUES (1, 'FUN-006', 'Pedro Costa', @cargoManutencao, @depManutencao, 'pedro@example.com', '(11) 98765-4326', 'rose', 1, SYSDATETIME());
GO

-- 13. Migração inicial de Materiais (Idempotente)
IF NOT EXISTS (SELECT 1 FROM dbo.Material WHERE codigoMaterial = 'MAT-001')
    INSERT INTO dbo.Material (idEmpresa, codigoMaterial, nome, unidade, saldoEstoque, estoqueMinimo, localizacaoArmazem, dataCadastro)
    VALUES (1, 'MAT-001', 'Eletrodo E7018', 'caixas', 18, 5, 'Prateleira A-01', SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Material WHERE codigoMaterial = 'MAT-002')
    INSERT INTO dbo.Material (idEmpresa, codigoMaterial, nome, unidade, saldoEstoque, estoqueMinimo, localizacaoArmazem, dataCadastro)
    VALUES (1, 'MAT-002', 'Disco de corte 7"', 'unidades', 4, 10, 'Prateleira A-03', SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Material WHERE codigoMaterial = 'MAT-003')
    INSERT INTO dbo.Material (idEmpresa, codigoMaterial, nome, unidade, saldoEstoque, estoqueMinimo, localizacaoArmazem, dataCadastro)
    VALUES (1, 'MAT-003', 'Luva de proteção', 'pares', 26, 8, 'Armário B-02', SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Material WHERE codigoMaterial = 'MAT-004')
    INSERT INTO dbo.Material (idEmpresa, codigoMaterial, nome, unidade, saldoEstoque, estoqueMinimo, localizacaoArmazem, dataCadastro)
    VALUES (1, 'MAT-004', 'Tubo de aço 2"', 'metros', 32, 10, 'Área C-01', SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Material WHERE codigoMaterial = 'MAT-005')
    INSERT INTO dbo.Material (idEmpresa, codigoMaterial, nome, unidade, saldoEstoque, estoqueMinimo, localizacaoArmazem, dataCadastro)
    VALUES (1, 'MAT-005', 'Óculos de segurança', 'unidades', 16, 5, 'Armário B-01', SYSDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.Material WHERE codigoMaterial = 'MAT-006')
    INSERT INTO dbo.Material (idEmpresa, codigoMaterial, nome, unidade, saldoEstoque, estoqueMinimo, localizacaoArmazem, dataCadastro)
    VALUES (1, 'MAT-006', 'Parafuso M12', 'unidades', 80, 20, 'Gaveta D-04', SYSDATETIME());
GO

-- 14. Triggers de Auditoria com captura de contexto do usuário (SESSION_CONTEXT)

-- Trigger Funcionario
CREATE OR ALTER TRIGGER trg_Funcionario_audit
ON dbo.Funcionario
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @user NVARCHAR(200) = CAST(SESSION_CONTEXT(N'UserName') AS NVARCHAR(200));
    IF @user IS NULL OR @user = '' SET @user = SYSTEM_USER;

    -- INSERT
    IF EXISTS (SELECT 1 FROM inserted) AND NOT EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.LogAuditoria (idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, valoresAnteriores, valoresPosteriores, detalhes, registradoEm)
        SELECT 
            i.idEmpresa,
            @user,
            3, -- Funcionários
            'Cadastro de funcionário: ' + i.nome,
            'INSERT',
            'Funcionario',
            CAST(i.idFuncionario AS NVARCHAR(100)),
            NULL,
            (SELECT * FROM inserted WHERE idFuncionario = i.idFuncionario FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            'Funcionário cadastrado com matrícula ' + i.codigoMatricula,
            SYSDATETIME()
        FROM inserted i;
    END

    -- UPDATE
    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.LogAuditoria (idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, valoresAnteriores, valoresPosteriores, detalhes, registradoEm)
        SELECT 
            i.idEmpresa,
            @user,
            3, -- Funcionários
            'Alteração de funcionário: ' + i.nome,
            'UPDATE',
            'Funcionario',
            CAST(i.idFuncionario AS NVARCHAR(100)),
            (SELECT * FROM deleted WHERE idFuncionario = d.idFuncionario FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            (SELECT * FROM inserted WHERE idFuncionario = i.idFuncionario FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            'Dados do funcionário ' + i.nome + ' atualizados',
            SYSDATETIME()
        FROM inserted i
        INNER JOIN deleted d ON i.idFuncionario = d.idFuncionario;
    END

    -- DELETE
    IF NOT EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.LogAuditoria (idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, valoresAnteriores, valoresPosteriores, detalhes, registradoEm)
        SELECT 
            d.idEmpresa,
            @user,
            3, -- Funcionários
            'Exclusão de funcionário: ' + d.nome,
            'DELETE',
            'Funcionario',
            CAST(d.idFuncionario AS NVARCHAR(100)),
            (SELECT * FROM deleted WHERE idFuncionario = d.idFuncionario FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            NULL,
            'Funcionário ' + d.nome + ' (matrícula ' + d.codigoMatricula + ') excluído',
            SYSDATETIME()
        FROM deleted d;
    END
END;
GO

-- Trigger Material
CREATE OR ALTER TRIGGER trg_Material_audit
ON dbo.Material
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @user NVARCHAR(200) = CAST(SESSION_CONTEXT(N'UserName') AS NVARCHAR(200));
    IF @user IS NULL OR @user = '' SET @user = SYSTEM_USER;

    -- INSERT
    IF EXISTS (SELECT 1 FROM inserted) AND NOT EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.LogAuditoria (idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, valoresAnteriores, valoresPosteriores, detalhes, registradoEm)
        SELECT 
            i.idEmpresa,
            @user,
            2, -- Materiais
            'Cadastro de material: ' + i.nome,
            'INSERT',
            'Material',
            CAST(i.idMaterial AS NVARCHAR(100)),
            NULL,
            (SELECT * FROM inserted WHERE idMaterial = i.idMaterial FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            'Material cadastrado com código ' + i.codigoMaterial + ' e estoque inicial ' + CAST(i.saldoEstoque AS NVARCHAR(20)),
            SYSDATETIME()
        FROM inserted i;
    END

    -- UPDATE
    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.LogAuditoria (idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, valoresAnteriores, valoresPosteriores, detalhes, registradoEm)
        SELECT 
            i.idEmpresa,
            @user,
            2, -- Materiais
            'Alteração de material: ' + i.nome,
            'UPDATE',
            'Material',
            CAST(i.idMaterial AS NVARCHAR(100)),
            (SELECT * FROM deleted WHERE idMaterial = d.idMaterial FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            (SELECT * FROM inserted WHERE idMaterial = i.idMaterial FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            'Material ' + i.nome + ' atualizado. Saldo anterior: ' + CAST(d.saldoEstoque AS NVARCHAR(20)) + ', novo: ' + CAST(i.saldoEstoque AS NVARCHAR(20)),
            SYSDATETIME()
        FROM inserted i
        INNER JOIN deleted d ON i.idMaterial = d.idMaterial;
    END

    -- DELETE
    IF NOT EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.LogAuditoria (idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, valoresAnteriores, valoresPosteriores, detalhes, registradoEm)
        SELECT 
            d.idEmpresa,
            @user,
            2, -- Materiais
            'Exclusão de material: ' + d.nome,
            'DELETE',
            'Material',
            CAST(d.idMaterial AS NVARCHAR(100)),
            (SELECT * FROM deleted WHERE idMaterial = d.idMaterial FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            NULL,
            'Material ' + d.nome + ' (' + d.codigoMaterial + ') excluído',
            SYSDATETIME()
        FROM deleted d;
    END
END;
GO

-- Trigger Tarefa
CREATE OR ALTER TRIGGER trg_Tarefa_audit
ON dbo.Tarefa
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @user NVARCHAR(200) = CAST(SESSION_CONTEXT(N'UserName') AS NVARCHAR(200));
    IF @user IS NULL OR @user = '' SET @user = SYSTEM_USER;

    -- INSERT
    IF EXISTS (SELECT 1 FROM inserted) AND NOT EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.LogAuditoria (idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, valoresAnteriores, valoresPosteriores, detalhes, registradoEm)
        SELECT 
            i.idEmpresa,
            @user,
            1, -- Tarefas
            'Criação de tarefa: ' + i.titulo,
            'INSERT',
            'Tarefa',
            CAST(i.idTarefa AS NVARCHAR(100)),
            NULL,
            (SELECT * FROM inserted WHERE idTarefa = i.idTarefa FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            'Tarefa ' + i.codigoTarefa + ' cadastrada para o funcionário ' + CAST(i.idFuncionario AS NVARCHAR(20)),
            SYSDATETIME()
        FROM inserted i;
    END

    -- UPDATE
    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.LogAuditoria (idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, valoresAnteriores, valoresPosteriores, detalhes, registradoEm)
        SELECT 
            i.idEmpresa,
            @user,
            1, -- Tarefas
            'Atualização de tarefa: ' + i.titulo,
            'UPDATE',
            'Tarefa',
            CAST(i.idTarefa AS NVARCHAR(100)),
            (SELECT * FROM deleted WHERE idTarefa = d.idTarefa FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            (SELECT * FROM inserted WHERE idTarefa = i.idTarefa FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            'Status alterado de ' + CAST(d.idStatus AS NVARCHAR(10)) + ' para ' + CAST(i.idStatus AS NVARCHAR(10)),
            SYSDATETIME()
        FROM inserted i
        INNER JOIN deleted d ON i.idTarefa = d.idTarefa;
    END

    -- DELETE
    IF NOT EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.LogAuditoria (idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, valoresAnteriores, valoresPosteriores, detalhes, registradoEm)
        SELECT 
            d.idEmpresa,
            @user,
            1, -- Tarefas
            'Exclusão de tarefa: ' + d.titulo,
            'DELETE',
            'Tarefa',
            CAST(d.idTarefa AS NVARCHAR(100)),
            (SELECT * FROM deleted WHERE idTarefa = d.idTarefa FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            NULL,
            'Tarefa ' + d.codigoTarefa + ' (' + d.titulo + ') excluída',
            SYSDATETIME()
        FROM deleted d;
    END
END;
GO

-- Trigger Usuario
CREATE OR ALTER TRIGGER trg_Usuario_audit
ON dbo.Usuario
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @user NVARCHAR(200) = CAST(SESSION_CONTEXT(N'UserName') AS NVARCHAR(200));
    IF @user IS NULL OR @user = '' SET @user = SYSTEM_USER;

    -- INSERT
    IF EXISTS (SELECT 1 FROM inserted) AND NOT EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.LogAuditoria (idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, valoresAnteriores, valoresPosteriores, detalhes, registradoEm)
        SELECT 
            i.idEmpresa,
            @user,
            5, -- Acessos
            'Cadastro de usuário: ' + i.nome,
            'INSERT',
            'Usuario',
            CAST(i.idUsuario AS NVARCHAR(100)),
            NULL,
            (SELECT idUsuario, idEmpresa, idFuncionario, nome, email, idPerfil, ativo, dataCadastro FROM inserted WHERE idUsuario = i.idUsuario FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            'Usuário ' + i.email + ' cadastrado com sucesso',
            SYSDATETIME()
        FROM inserted i;
    END

    -- UPDATE
    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.LogAuditoria (idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, valoresAnteriores, valoresPosteriores, detalhes, registradoEm)
        SELECT 
            i.idEmpresa,
            @user,
            6, -- Perfil
            'Alteração de usuário: ' + i.nome,
            'UPDATE',
            'Usuario',
            CAST(i.idUsuario AS NVARCHAR(100)),
            (SELECT idUsuario, idEmpresa, idFuncionario, nome, email, idPerfil, ativo, dataCadastro FROM deleted WHERE idUsuario = d.idUsuario FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            (SELECT idUsuario, idEmpresa, idFuncionario, nome, email, idPerfil, ativo, dataCadastro FROM inserted WHERE idUsuario = i.idUsuario FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            'Dados de perfil/acesso do usuário ' + i.email + ' atualizados',
            SYSDATETIME()
        FROM inserted i
        INNER JOIN deleted d ON i.idUsuario = d.idUsuario;
    END

    -- DELETE
    IF NOT EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.LogAuditoria (idEmpresa, atorIdentificador, idArea, acao, tipoOperacao, entidade, idRegistroAfetado, valoresAnteriores, valoresPosteriores, detalhes, registradoEm)
        SELECT 
            d.idEmpresa,
            @user,
            5, -- Acessos
            'Exclusão de usuário: ' + d.nome,
            'DELETE',
            'Usuario',
            CAST(d.idUsuario AS NVARCHAR(100)),
            (SELECT idUsuario, idEmpresa, idFuncionario, nome, email, idPerfil, ativo, dataCadastro FROM deleted WHERE idUsuario = d.idUsuario FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
            NULL,
            'Usuário ' + d.email + ' excluído do sistema',
            SYSDATETIME()
        FROM deleted d;
    END
END;
GO

PRINT 'Migração V8 executada com sucesso!';
