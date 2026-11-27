IF NOT EXISTS (SELECT * FROM sys.tables t JOIN sys.schemas s ON t.schema_id = s.schema_id WHERE s.name = 'sch_user' AND t.name = 'account_user')
BEGIN
    CREATE TABLE sch_user.account_user (
        id          BIGINT IDENTITY(1,1) PRIMARY KEY,
        username    VARCHAR(100) NOT NULL,
        password    VARCHAR(255) NOT NULL,
        role        VARCHAR(30) NOT NULL,
        person_id   BIGINT NOT NULL,
        created_at  DATETIME2 NOT NULL DEFAULT GETDATE(),
        updated_at  DATETIME2 NOT NULL DEFAULT GETDATE(),
        CONSTRAINT fk_account_user_person FOREIGN KEY (person_id) REFERENCES sch_person.person(id)
    );

    CREATE NONCLUSTERED INDEX idx_username_account_user
        ON sch_user.account_user (username);
END;
