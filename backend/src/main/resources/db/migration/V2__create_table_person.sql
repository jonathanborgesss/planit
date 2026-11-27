IF NOT EXISTS (SELECT * FROM sys.tables t JOIN sys.schemas s ON t.schema_id = s.schema_id WHERE s.name = 'sch_person' AND t.name = 'person')
BEGIN
    CREATE TABLE sch_person.person (
        id          BIGINT IDENTITY(1,1) PRIMARY KEY,
        name        VARCHAR(255) NOT NULL,
        document    VARCHAR(20) NOT NULL UNIQUE,
        email       VARCHAR(255),
        phone       VARCHAR(20),
        created_at  DATETIME2 NOT NULL DEFAULT GETDATE(),
        updated_at  DATETIME2 NOT NULL DEFAULT GETDATE()
    );

    CREATE NONCLUSTERED INDEX idx_document_person
        ON sch_person.person (document);
END;
