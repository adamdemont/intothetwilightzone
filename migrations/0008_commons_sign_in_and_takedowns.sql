-- From commons 1.12.1: UserPasskeys, UserIdentities, AuthChallenges, RateLimits, TakedownRequests (Adam, 2026-12-15 13:37 UTC).
-- The first four already exist here (0003, renamed in 0006): this adds the columns commons has, keeping every row.
-- TakedownNotices moves into commons' TakedownRequests, keeping every row, then is dropped.
-- No table rebuilt here is referenced by another table, so no row elsewhere can be lost.
PRAGMA defer_foreign_keys = ON;

-- UserPasskeys. Site columns: DeviceType ('singleDevice' or 'multiDevice'). Transports stays a comma list.
ALTER TABLE UserPasskeys ADD COLUMN AAGUID TEXT;

-- UserIdentities: what the provider said at the last sign-in.
ALTER TABLE UserIdentities ADD COLUMN Email TEXT;
ALTER TABLE UserIdentities ADD COLUMN IsEmailVerified BOOLEAN CHECK (IsEmailVerified IN (0, 1));
ALTER TABLE UserIdentities ADD COLUMN LastUsedAt DATETIME;

-- AuthChallenges. Rows live minutes and the old ones are not hashed, so they are cleared: anyone in the middle of
-- signing in when this runs starts again. Site columns: Kind, DataJSON.
DELETE FROM AuthChallenges;
ALTER TABLE AuthChallenges ADD COLUMN UserID INTEGER REFERENCES Users(ID) ON DELETE CASCADE;
ALTER TABLE AuthChallenges ADD COLUMN Purpose TEXT NOT NULL DEFAULT 'Other';
ALTER TABLE AuthChallenges ADD COLUMN Email TEXT;
ALTER TABLE AuthChallenges ADD COLUMN UsedAt DATETIME;
ALTER TABLE AuthChallenges ADD COLUMN Attempts INTEGER NOT NULL DEFAULT 0 CHECK (Attempts >= 0);
CREATE INDEX IF NOT EXISTS ix_AuthChallenges_UserID ON AuthChallenges(UserID);
CREATE TRIGGER IF NOT EXISTS trg_AuthChallenges_updated AFTER UPDATE ON AuthChallenges FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE AuthChallenges SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- RateLimits: WindowStart was seconds since 1970; commons keeps a UTC DATETIME.
CREATE TABLE RateLimits__new (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  LimitKey TEXT NOT NULL,
  WindowStart DATETIME NOT NULL,
  Count INTEGER NOT NULL DEFAULT 0,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (LimitKey, WindowStart),
  CHECK (Count >= 0)
);
INSERT INTO RateLimits__new (ID, LimitKey, WindowStart, Count, CreatedAt, UpdatedAt)
  SELECT ID, LimitKey, strftime('%Y-%m-%d %H:%M:%S.000', WindowStart, 'unixepoch'), Count, CreatedAt, UpdatedAt FROM RateLimits;
DROP TABLE RateLimits;
ALTER TABLE RateLimits__new RENAME TO RateLimits;
CREATE INDEX IF NOT EXISTS ix_RateLimits_WindowStart ON RateLimits(WindowStart);
CREATE TRIGGER IF NOT EXISTS trg_RateLimits_updated AFTER UPDATE ON RateLimits FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE RateLimits SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- TakedownRequests (Content). Site columns: IsGoodFaithStatement, IsAccuracyStatement, Signature (the statements the
-- DMCA form makes a sender confirm, 17 USC 512(c)(3)), LegacyID.
CREATE TABLE IF NOT EXISTS TakedownRequests (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  NoticeType TEXT NOT NULL DEFAULT 'Copyright',
  ClaimantName TEXT NOT NULL,
  ClaimantOrganization TEXT,
  ClaimantEmail TEXT,
  ClaimantAddress TEXT,
  WorkDescription TEXT NOT NULL,
  InfringingURLs TEXT NOT NULL,
  EntityType TEXT,
  EntityID INTEGER,
  EntityKey TEXT,
  Status TEXT NOT NULL DEFAULT 'Received',
  ReceivedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ResolvedAt DATETIME,
  ResponseNotes TEXT,
  CounterNoticeOfID INTEGER REFERENCES TakedownRequests(ID),
  DocumentURL TEXT,
  HandledByUserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL,
  IsGoodFaithStatement BOOLEAN NOT NULL DEFAULT 0 CHECK (IsGoodFaithStatement IN (0, 1)),
  IsAccuracyStatement BOOLEAN NOT NULL DEFAULT 0 CHECK (IsAccuracyStatement IN (0, 1)),
  Signature TEXT,
  LegacyID TEXT UNIQUE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (((EntityID IS NOT NULL) + (EntityKey IS NOT NULL)) <= 1)
);
CREATE INDEX IF NOT EXISTS ix_TakedownRequests_CounterNoticeOfID ON TakedownRequests(CounterNoticeOfID);
CREATE INDEX IF NOT EXISTS ix_TakedownRequests_HandledByUserID ON TakedownRequests(HandledByUserID);
CREATE INDEX IF NOT EXISTS ix_TakedownRequests_Status ON TakedownRequests(Status);
CREATE TRIGGER IF NOT EXISTS trg_TakedownRequests_updated AFTER UPDATE ON TakedownRequests FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE TakedownRequests SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;
INSERT INTO TakedownRequests (ID, NoticeType, ClaimantName, ClaimantOrganization, ClaimantEmail, WorkDescription, InfringingURLs, Status, ReceivedAt, ResolvedAt, ResponseNotes, IsGoodFaithStatement, IsAccuracyStatement, Signature, LegacyID, CreatedAt, UpdatedAt)
  SELECT ID, 'Copyright', SenderName, Organization, Email, WorkDescription, URLs,
    CASE Status WHEN 'Actioned' THEN 'Removed' WHEN 'Dismissed' THEN 'Rejected' ELSE 'Received' END,
    CreatedAt, ResolvedAt, Note, IsGoodFaithStatement, IsAccuracyStatement, Signature, LegacyID, CreatedAt, UpdatedAt
  FROM TakedownNotices WHERE 1;
DROP TABLE TakedownNotices;
