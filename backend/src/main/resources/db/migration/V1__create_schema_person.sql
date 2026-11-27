IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = 'sch_person')
BEGIN
    EXEC('CREATE SCHEMA sch_person');
END;
