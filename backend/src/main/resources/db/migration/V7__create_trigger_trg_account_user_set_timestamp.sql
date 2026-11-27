CREATE OR ALTER TRIGGER trg_account_user_set_timestamp
ON sch_user.account_user
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE u
    SET updated_at = GETDATE()
    FROM sch_user.account_user u
    INNER JOIN inserted i ON u.id = i.id;
END;
