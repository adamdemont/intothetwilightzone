-- From commons 1.12.1: rebuild Comments, Reactions, ListItems, Attachments, ModerationReports, AuditEvents.

-- Site: Users is NOT rebuilt. Since 0003 its Email has been optional and unique when filled (UNIQUE COLLATE NOCASE),
-- which is what commons 1.12 asks for, so the rebuilt table would be identical. Rebuilding it would also be harmful:
-- DROP TABLE Users runs an implicit DELETE, and the ON DELETE CASCADE on Profiles, Sessions, Lists, UserPasskeys and
-- UserIdentities would empty those tables (defer_foreign_keys defers checks, not cascades). Proven in
-- scripts/check-migrations.mjs.

-- Rebuild Comments as commons' current table, keeping every row and ID and this app's own columns (Status, EditedAt, LegacyID).
-- D1 runs a migration in one transaction; with other SQLite tools, run it inside BEGIN ... COMMIT.
PRAGMA defer_foreign_keys = ON;
CREATE TABLE Comments__rebuild AS SELECT * FROM Comments;
DROP TABLE Comments;
CREATE TABLE Comments (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL, -- Site: as in 0003
  EntityType TEXT NOT NULL,
  EntityID INTEGER,
  EntityKey TEXT,
  ParentCommentID INTEGER REFERENCES Comments(ID),
  Body TEXT NOT NULL,
  IsEdited BOOLEAN NOT NULL DEFAULT 0 CHECK (IsEdited IN (0, 1)),
  IsDeleted BOOLEAN NOT NULL DEFAULT 0 CHECK (IsDeleted IN (0, 1)),
  Status TEXT NOT NULL DEFAULT 'Visible',
  EditedAt DATETIME,
  LegacyID TEXT UNIQUE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (((EntityID IS NOT NULL) + (EntityKey IS NOT NULL)) = 1)
);
INSERT INTO Comments (ID, UserID, EntityType, EntityID, ParentCommentID, Body, IsEdited, IsDeleted, Status, EditedAt, LegacyID, CreatedAt, UpdatedAt, EntityKey) SELECT ID, UserID, EntityType, EntityID, ParentCommentID, Body, COALESCE(IsEdited, 0), COALESCE(IsDeleted, 0), Status, EditedAt, LegacyID, COALESCE(CreatedAt, CURRENT_TIMESTAMP), COALESCE(UpdatedAt, CURRENT_TIMESTAMP), EntityKey FROM Comments__rebuild;
DROP TABLE Comments__rebuild;
CREATE INDEX IF NOT EXISTS ix_Comments_UserID ON Comments(UserID);
CREATE INDEX IF NOT EXISTS ix_Comments_ParentCommentID ON Comments(ParentCommentID);
CREATE TRIGGER IF NOT EXISTS trg_Comments_updated AFTER UPDATE ON Comments FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE Comments SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;
CREATE INDEX ix_Comments_Entity ON Comments(EntityType, EntityID, CreatedAt);
CREATE INDEX ix_Comments_Status ON Comments(Status, CreatedAt);

-- Rebuild Reactions as commons' current table, keeping every row and ID.
-- D1 runs a migration in one transaction; with other SQLite tools, run it inside BEGIN ... COMMIT.
-- These rules from your table aren't commons rules and weren't carried over (add them back here if you need them): UNIQUE (UserID, EntityKey)
PRAGMA defer_foreign_keys = ON;
CREATE TABLE Reactions__rebuild AS SELECT * FROM Reactions;
DROP TABLE Reactions;
CREATE TABLE Reactions (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER NOT NULL REFERENCES Users(ID) ON DELETE CASCADE, -- Site: as in 0003
  EntityType TEXT NOT NULL,
  EntityID INTEGER,
  EntityKey TEXT,
  Reaction TEXT NOT NULL DEFAULT 'Like',
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (UserID, EntityType, EntityID, Reaction),
  UNIQUE (UserID, EntityKey) -- Site: one vote per member per record, as in 0003,
  CHECK (((EntityID IS NOT NULL) + (EntityKey IS NOT NULL)) = 1)
);
INSERT INTO Reactions (ID, UserID, EntityType, EntityID, EntityKey, Reaction, CreatedAt, UpdatedAt) SELECT ID, UserID, EntityType, EntityID, EntityKey, COALESCE(Reaction, 'Like'), COALESCE(CreatedAt, CURRENT_TIMESTAMP), COALESCE(UpdatedAt, CURRENT_TIMESTAMP) FROM Reactions__rebuild;
DROP TABLE Reactions__rebuild;
CREATE UNIQUE INDEX IF NOT EXISTS ux_Reactions_UserID_EntityType_EntityKey_Reaction ON Reactions(UserID, EntityType, EntityKey, Reaction) WHERE UserID IS NOT NULL AND EntityType IS NOT NULL AND EntityKey IS NOT NULL AND Reaction IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_Reactions_UserID ON Reactions(UserID);
CREATE TRIGGER IF NOT EXISTS trg_Reactions_updated AFTER UPDATE ON Reactions FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE Reactions SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;
CREATE INDEX ix_Reactions_EntityKey ON Reactions(EntityKey);

-- Rebuild ListItems as commons' current table, keeping every row and ID and this app's own columns (AddedOn).
-- D1 runs a migration in one transaction; with other SQLite tools, run it inside BEGIN ... COMMIT.
PRAGMA defer_foreign_keys = ON;
CREATE TABLE ListItems__rebuild AS SELECT * FROM ListItems;
DROP TABLE ListItems;
CREATE TABLE ListItems (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  ListID INTEGER NOT NULL REFERENCES Lists(ID) ON DELETE CASCADE, -- Site: as in 0003
  EntityType TEXT,
  EntityID INTEGER,
  EntityKey TEXT,
  Text TEXT,
  SortOrder INTEGER,
  IsChecked BOOLEAN NOT NULL DEFAULT 0 CHECK (IsChecked IN (0, 1)),
  Notes TEXT,
  AddedOn TEXT, -- Site: TEXT so a partial date (1985, 1985-09) sorts as text (commons check date-declared)
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (((EntityID IS NOT NULL) + (Text IS NOT NULL)) <= 1),
  CHECK (((EntityID IS NOT NULL) + (EntityKey IS NOT NULL)) <= 1)
);
INSERT INTO ListItems (ID, ListID, EntityType, EntityID, EntityKey, Text, SortOrder, IsChecked, Notes, AddedOn, CreatedAt, UpdatedAt) SELECT ID, ListID, EntityType, EntityID, EntityKey, Text, SortOrder, COALESCE(IsChecked, 0), Notes, AddedOn, COALESCE(CreatedAt, CURRENT_TIMESTAMP), COALESCE(UpdatedAt, CURRENT_TIMESTAMP) FROM ListItems__rebuild;
DROP TABLE ListItems__rebuild;
CREATE INDEX IF NOT EXISTS ix_ListItems_ListID ON ListItems(ListID);
CREATE TRIGGER IF NOT EXISTS trg_ListItems_updated AFTER UPDATE ON ListItems FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE ListItems SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;
CREATE UNIQUE INDEX ux_ListItems_ListID_EntityKey ON ListItems(ListID, EntityKey) WHERE EntityKey IS NOT NULL;
CREATE INDEX ix_ListItems_EntityKey ON ListItems(EntityKey);

-- Rebuild Attachments as commons' current table, keeping every row and ID and this app's own columns (Kind, Title, Rights, License, Body, LinkURL, Status, ReviewNote, ReviewedByUserID, ReviewedAt, LegacyID).
-- D1 runs a migration in one transaction; with other SQLite tools, run it inside BEGIN ... COMMIT.
PRAGMA defer_foreign_keys = ON;
CREATE TABLE Attachments__rebuild AS SELECT * FROM Attachments;
DROP TABLE Attachments;
CREATE TABLE Attachments (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL, -- Site: as in 0003
  EntityType TEXT, -- Site: optional, as in 0003 (a contribution about no one record)
  EntityID INTEGER,
  EntityKey TEXT,
  FileName TEXT, -- Site: optional (written pieces and links have no file)
  FileURL TEXT, -- Site: optional (written pieces and links have no file)
  MediaType TEXT,
  SizeBytes INTEGER NOT NULL DEFAULT 0, -- Site: as in 0003
  Checksum TEXT,
  Description TEXT,
  Kind TEXT NOT NULL,
  Title TEXT NOT NULL,
  Rights TEXT NOT NULL,
  License TEXT,
  Body TEXT,
  LinkURL TEXT,
  Status TEXT NOT NULL DEFAULT 'Draft',
  ReviewNote TEXT,
  ReviewedByUserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL,
  ReviewedAt DATETIME,
  LegacyID TEXT UNIQUE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (((EntityID IS NOT NULL) + (EntityKey IS NOT NULL)) <= 1) -- Site: at most one (a general contribution, or a report on a target deleted before 0003, has neither)
);
INSERT INTO Attachments (ID, UserID, EntityType, EntityID, EntityKey, Kind, Title, FileName, FileURL, MediaType, SizeBytes, Checksum, Description, Rights, License, Body, LinkURL, Status, ReviewNote, ReviewedByUserID, ReviewedAt, LegacyID, CreatedAt, UpdatedAt) SELECT ID, UserID, EntityType, EntityID, EntityKey, Kind, Title, FileName, FileURL, MediaType, SizeBytes, Checksum, Description, Rights, License, Body, LinkURL, Status, ReviewNote, ReviewedByUserID, ReviewedAt, LegacyID, COALESCE(CreatedAt, CURRENT_TIMESTAMP), COALESCE(UpdatedAt, CURRENT_TIMESTAMP) FROM Attachments__rebuild;
DROP TABLE Attachments__rebuild;
CREATE INDEX IF NOT EXISTS ix_Attachments_UserID ON Attachments(UserID);
CREATE TRIGGER IF NOT EXISTS trg_Attachments_updated AFTER UPDATE ON Attachments FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE Attachments SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;
CREATE INDEX ix_Attachments_Status ON Attachments(Status, CreatedAt);
CREATE INDEX ix_Attachments_EntityKey ON Attachments(EntityKey, Status);

-- Rebuild ModerationReports as commons' current table, keeping every row and ID and this app's own columns (LegacyTargetID, LegacyID).
-- D1 runs a migration in one transaction; with other SQLite tools, run it inside BEGIN ... COMMIT.
PRAGMA defer_foreign_keys = ON;
CREATE TABLE ModerationReports__rebuild AS SELECT * FROM ModerationReports;
DROP TABLE ModerationReports;
CREATE TABLE ModerationReports (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  ReporterProfileID INTEGER REFERENCES Profiles(ID) ON DELETE SET NULL, -- Site: as in 0003
  EntityType TEXT NOT NULL,
  EntityID INTEGER,
  EntityKey TEXT,
  Reason TEXT NOT NULL,
  Details TEXT,
  Status TEXT NOT NULL DEFAULT 'Open',
  ReviewedByUserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL, -- Site: as in 0003
  ResolvedAt DATETIME,
  LegacyTargetID TEXT,
  LegacyID TEXT UNIQUE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (((EntityID IS NOT NULL) + (EntityKey IS NOT NULL)) <= 1) -- Site: at most one (a general contribution, or a report on a target deleted before 0003, has neither)
);
INSERT INTO ModerationReports (ID, ReporterProfileID, EntityType, EntityID, Reason, Details, Status, ReviewedByUserID, ResolvedAt, LegacyTargetID, LegacyID, CreatedAt, UpdatedAt, EntityKey) SELECT ID, ReporterProfileID, EntityType, EntityID, Reason, Details, COALESCE(Status, 'Open'), ReviewedByUserID, ResolvedAt, LegacyTargetID, LegacyID, COALESCE(CreatedAt, CURRENT_TIMESTAMP), COALESCE(UpdatedAt, CURRENT_TIMESTAMP), EntityKey FROM ModerationReports__rebuild;
DROP TABLE ModerationReports__rebuild;
CREATE INDEX IF NOT EXISTS ix_ModerationReports_ReporterProfileID ON ModerationReports(ReporterProfileID);
CREATE INDEX IF NOT EXISTS ix_ModerationReports_ReviewedByUserID ON ModerationReports(ReviewedByUserID);
CREATE TRIGGER IF NOT EXISTS trg_ModerationReports_updated AFTER UPDATE ON ModerationReports FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE ModerationReports SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;
CREATE INDEX ix_ModerationReports_Status ON ModerationReports(Status, CreatedAt);

-- Rebuild AuditEvents as commons' current table, keeping every row and ID and this app's own columns (Note, LegacyID).
-- D1 runs a migration in one transaction; with other SQLite tools, run it inside BEGIN ... COMMIT.
PRAGMA defer_foreign_keys = ON;
CREATE TABLE AuditEvents__rebuild AS SELECT * FROM AuditEvents;
DROP TABLE AuditEvents;
CREATE TABLE AuditEvents (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL, -- Site: as in 0003
  Action TEXT NOT NULL,
  EntityType TEXT,
  EntityID INTEGER,
  EntityKey TEXT,
  Summary TEXT,
  ChangesJSON TEXT,
  IPAddress TEXT,
  UserAgent TEXT,
  OccurredAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Note TEXT,
  LegacyID INTEGER UNIQUE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (((EntityID IS NOT NULL) + (EntityKey IS NOT NULL)) <= 1)
);
INSERT INTO AuditEvents (ID, UserID, Action, EntityType, EntityID, EntityKey, Summary, Note, ChangesJSON, IPAddress, UserAgent, OccurredAt, LegacyID, CreatedAt, UpdatedAt) SELECT ID, UserID, Action, EntityType, EntityID, EntityKey, Summary, Note, ChangesJSON, IPAddress, UserAgent, COALESCE(OccurredAt, CURRENT_TIMESTAMP), LegacyID, COALESCE(CreatedAt, CURRENT_TIMESTAMP), COALESCE(UpdatedAt, CURRENT_TIMESTAMP) FROM AuditEvents__rebuild;
DROP TABLE AuditEvents__rebuild;
CREATE INDEX IF NOT EXISTS ix_AuditEvents_UserID ON AuditEvents(UserID);
CREATE TRIGGER IF NOT EXISTS trg_AuditEvents_updated AFTER UPDATE ON AuditEvents FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE AuditEvents SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;
CREATE INDEX ix_AuditEvents_OccurredAt ON AuditEvents(OccurredAt);
