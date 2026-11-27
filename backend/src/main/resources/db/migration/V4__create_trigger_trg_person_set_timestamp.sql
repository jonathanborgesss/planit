CREATE OR ALTER TRIGGER trg_person_set_timestamp
ON sch_person.person
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE p
    SET updated_at = GETDATE()
    FROM sch_person.person p
    INNER JOIN inserted i ON p.id = i.id;
END;
