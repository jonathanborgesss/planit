IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = 'sch_user')
BEGIN
    EXEC('CREATE SCHEMA sch_user');
END;
