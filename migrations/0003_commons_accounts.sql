-- Fan accounts on commons tables (docs/plans/commons-tables-2026-12-15.md, decision 0025).
-- Written by `commons add Users Profiles Sessions AuditEvents Feedback Lists ListItems Reactions Communities SocialPosts
-- Comments Attachments ModerationReports` (commons 1.0.0; commons.json records what came from it), then edited for this
-- site as commons allows. Every edit is marked "Site:". Tables with no commons match are at the end ("Site tables").
--
-- It creates the new tables BESIDE the old ones (0001, 0002) and copies every row across, keeping each old text id in
-- LegacyID. No old row is changed or dropped: the old tables stay as a backup until a later migration removes them.
-- SQLite table names ignore case, so the old `users` and `sessions` are first renamed `legacy_users` and
-- `legacy_sessions` to make room for commons' Users and Sessions. Running this file a second time stops at that first
-- rename (legacy_users already exists) and changes nothing.
-- Times are UTC text, 'YYYY-MM-DD HH:MM:SS.SSS' (the old tables used Unix milliseconds).

ALTER TABLE users RENAME TO legacy_users;
ALTER TABLE sessions RENAME TO legacy_sessions;

-- Users (Core). Left out until their tables are added: PersonID
-- Site: Email is optional (passkey-only accounts have none) and case-insensitive; Role adds 'Moderator';
-- AuthProvider adds 'Passkey' and records how the account was first made (linked sign-ins are in UserIdentities).
-- Site columns: IsEmailVerified; WebAuthnUserID (the passkey user handle, never changes); LegacyID (the old text id).
CREATE TABLE IF NOT EXISTS Users (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  Email TEXT UNIQUE COLLATE NOCASE,
  DisplayName TEXT,
  AuthProvider TEXT NOT NULL DEFAULT 'Email',
  AuthSubject TEXT,
  TimeZone TEXT NOT NULL DEFAULT 'America/New_York',
  Locale TEXT,
  Role TEXT NOT NULL DEFAULT 'Member',
  Status TEXT NOT NULL DEFAULT 'Active',
  AvatarURL TEXT,
  LastLoginAt DATETIME,
  IsEmailVerified BOOLEAN NOT NULL DEFAULT 0 CHECK (IsEmailVerified IN (0, 1)),
  WebAuthnUserID TEXT NOT NULL UNIQUE,
  LegacyID TEXT UNIQUE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_Users_AuthProvider_AuthSubject ON Users(AuthProvider, AuthSubject) WHERE AuthProvider IS NOT NULL AND AuthSubject IS NOT NULL;
CREATE TRIGGER IF NOT EXISTS trg_Users_updated AFTER UPDATE ON Users FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE Users SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- Profiles (Community). Left out until their tables are added: LocalityID
-- Site: Handle keeps the member's capitals but is unique ignoring case. Site column: ShowFavorites.
CREATE TABLE IF NOT EXISTS Profiles (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER NOT NULL UNIQUE REFERENCES Users(ID) ON DELETE CASCADE,
  Handle TEXT NOT NULL UNIQUE COLLATE NOCASE,
  DisplayName TEXT,
  Bio TEXT,
  AvatarURL TEXT,
  BannerURL TEXT,
  WebsiteURL TEXT,
  IsPrivate BOOLEAN NOT NULL DEFAULT 0 CHECK (IsPrivate IN (0, 1)),
  IsVerified BOOLEAN NOT NULL DEFAULT 0 CHECK (IsVerified IN (0, 1)),
  ShowFavorites BOOLEAN NOT NULL DEFAULT 0 CHECK (ShowFavorites IN (0, 1)),
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER IF NOT EXISTS trg_Profiles_updated AFTER UPDATE ON Profiles FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE Profiles SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- Sessions (App Platform)
-- Site columns: SessionHash (SHA-256 of the cookie; the cookie itself is never stored) and ExpiresAt.
-- IPAddress and UserAgent stay empty: the site keeps only a rough device name.
CREATE TABLE IF NOT EXISTS Sessions (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER NOT NULL REFERENCES Users(ID) ON DELETE CASCADE,
  DeviceName TEXT,
  Platform TEXT,
  IPAddress TEXT,
  UserAgent TEXT,
  StartedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  LastSeenAt DATETIME,
  EndedAt DATETIME,
  SessionHash TEXT NOT NULL UNIQUE,
  ExpiresAt DATETIME NOT NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_Sessions_UserID ON Sessions(UserID);
CREATE INDEX IF NOT EXISTS ix_Sessions_ExpiresAt ON Sessions(ExpiresAt);
CREATE TRIGGER IF NOT EXISTS trg_Sessions_updated AFTER UPDATE ON Sessions FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE Sessions SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- AuditEvents (App Platform)
-- Site: Summary holds the moderator's action (e.g. "post:hidden"). Site columns: EntityKey (a record key or an old
-- text id, when the target has no number), Note, LegacyID.
CREATE TABLE IF NOT EXISTS AuditEvents (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL,
  Action TEXT NOT NULL,
  EntityType TEXT,
  EntityID INTEGER,
  EntityKey TEXT,
  Summary TEXT,
  Note TEXT,
  ChangesJSON TEXT,
  IPAddress TEXT,
  UserAgent TEXT,
  OccurredAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  LegacyID INTEGER UNIQUE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_AuditEvents_UserID ON AuditEvents(UserID);
CREATE INDEX IF NOT EXISTS ix_AuditEvents_OccurredAt ON AuditEvents(OccurredAt);
CREATE TRIGGER IF NOT EXISTS trg_AuditEvents_updated AFTER UPDATE ON AuditEvents FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE AuditEvents SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- Feedback (App Platform): fans' suggestions for the site.
-- Site: FeedbackType adds 'New Record' and 'Correction' (an idea is 'Suggestion'). Status: New (waiting), Done
-- (accepted), Declined. Site columns: Title, Sources, WantsCredit, ReviewNote, ReviewedByUserID, ReviewedAt, LegacyID.
CREATE TABLE IF NOT EXISTS Feedback (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL,
  FeedbackType TEXT NOT NULL,
  Title TEXT NOT NULL,
  Message TEXT NOT NULL,
  PageURL TEXT,
  AppVersion TEXT,
  Sources TEXT,
  WantsCredit BOOLEAN NOT NULL DEFAULT 1 CHECK (WantsCredit IN (0, 1)),
  Status TEXT NOT NULL DEFAULT 'New',
  ReviewNote TEXT,
  ReviewedByUserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL,
  ReviewedAt DATETIME,
  LegacyID TEXT UNIQUE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_Feedback_UserID ON Feedback(UserID);
CREATE INDEX IF NOT EXISTS ix_Feedback_Status ON Feedback(Status, CreatedAt);
CREATE TRIGGER IF NOT EXISTS trg_Feedback_updated AFTER UPDATE ON Feedback FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE Feedback SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- Lists (Content): each member's five lists. Site column: ListKey (favorite, later, watched, owned, wanted).
CREATE TABLE IF NOT EXISTS Lists (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER REFERENCES Users(ID) ON DELETE CASCADE,
  Name TEXT NOT NULL,
  Description TEXT,
  ListType TEXT,
  Visibility TEXT NOT NULL DEFAULT 'Private',
  IsOrdered BOOLEAN NOT NULL DEFAULT 0 CHECK (IsOrdered IN (0, 1)),
  ListKey TEXT,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_Lists_UserID ON Lists(UserID);
CREATE UNIQUE INDEX IF NOT EXISTS ux_Lists_UserID_ListKey ON Lists(UserID, ListKey) WHERE ListKey IS NOT NULL;
CREATE TRIGGER IF NOT EXISTS trg_Lists_updated AFTER UPDATE ON Lists FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE Lists SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- ListItems (Content)
-- Site columns: EntityKey (the record, e.g. "episodes/1959/walking-distance"; site records live in files, so they have
-- no EntityID) and AddedOn (the date the member added it, as the browser checklist keeps it).
CREATE TABLE IF NOT EXISTS ListItems (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  ListID INTEGER NOT NULL REFERENCES Lists(ID) ON DELETE CASCADE,
  EntityType TEXT,
  EntityID INTEGER,
  EntityKey TEXT,
  Text TEXT,
  SortOrder INTEGER,
  IsChecked BOOLEAN NOT NULL DEFAULT 0 CHECK (IsChecked IN (0, 1)),
  Notes TEXT,
  AddedOn DATE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (((EntityID IS NOT NULL) + (Text IS NOT NULL)) <= 1)
);
CREATE INDEX IF NOT EXISTS ix_ListItems_ListID ON ListItems(ListID);
CREATE UNIQUE INDEX IF NOT EXISTS ux_ListItems_ListID_EntityKey ON ListItems(ListID, EntityKey) WHERE EntityKey IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_ListItems_EntityKey ON ListItems(EntityKey);
CREATE TRIGGER IF NOT EXISTS trg_ListItems_updated AFTER UPDATE ON ListItems FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE ListItems SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- Reactions (Content): fans' thumbs up and down (decision 0008).
-- Site: Reaction is 'Up' or 'Down'; one per member per record (replaces the unique on UserID, EntityType, EntityID,
-- Reaction); EntityID is empty and Site column EntityKey names the record.
CREATE TABLE IF NOT EXISTS Reactions (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER NOT NULL REFERENCES Users(ID) ON DELETE CASCADE,
  EntityType TEXT NOT NULL,
  EntityID INTEGER,
  EntityKey TEXT NOT NULL,
  Reaction TEXT NOT NULL DEFAULT 'Like',
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (UserID, EntityKey)
);
CREATE INDEX IF NOT EXISTS ix_Reactions_UserID ON Reactions(UserID);
CREATE INDEX IF NOT EXISTS ix_Reactions_EntityKey ON Reactions(EntityKey);
CREATE TRIGGER IF NOT EXISTS trg_Reactions_updated AFTER UPDATE ON Reactions FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE Reactions SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- Communities (Community): the forum sections. Left out until their tables are added: CategoryID
-- Site column: SortOrder.
CREATE TABLE IF NOT EXISTS Communities (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  Name TEXT NOT NULL,
  Slug TEXT NOT NULL UNIQUE,
  Description TEXT,
  Visibility TEXT NOT NULL DEFAULT 'Public',
  RulesText TEXT,
  ImageURL TEXT,
  CreatedByProfileID INTEGER REFERENCES Profiles(ID) ON DELETE SET NULL,
  SortOrder INTEGER,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_Communities_CreatedByProfileID ON Communities(CreatedByProfileID);
CREATE TRIGGER IF NOT EXISTS trg_Communities_updated AFTER UPDATE ON Communities FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE Communities SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- SocialPosts (Community): forum topics. Replies are Comments on them.
-- Site: ProfileID is empty once the author deletes their account. Site columns: Status (Pending, Visible, Hidden),
-- IsLocked, PostCount, LastPostAt, EntityKey (the record the topic is about), LegacyID.
CREATE TABLE IF NOT EXISTS SocialPosts (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  ProfileID INTEGER REFERENCES Profiles(ID) ON DELETE SET NULL,
  CommunityID INTEGER REFERENCES Communities(ID),
  RepostOfID INTEGER REFERENCES SocialPosts(ID),
  Title TEXT,
  Body TEXT,
  LinkURL TEXT,
  Visibility TEXT NOT NULL DEFAULT 'Public',
  IsPinned BOOLEAN NOT NULL DEFAULT 0 CHECK (IsPinned IN (0, 1)),
  PostedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  EditedAt DATETIME,
  IsDeleted BOOLEAN NOT NULL DEFAULT 0 CHECK (IsDeleted IN (0, 1)),
  Status TEXT NOT NULL DEFAULT 'Visible',
  IsLocked BOOLEAN NOT NULL DEFAULT 0 CHECK (IsLocked IN (0, 1)),
  PostCount INTEGER NOT NULL DEFAULT 0,
  LastPostAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  EntityKey TEXT,
  LegacyID TEXT UNIQUE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_SocialPosts_ProfileID ON SocialPosts(ProfileID);
CREATE INDEX IF NOT EXISTS ix_SocialPosts_CommunityID ON SocialPosts(CommunityID, Status, IsPinned, LastPostAt);
CREATE INDEX IF NOT EXISTS ix_SocialPosts_RepostOfID ON SocialPosts(RepostOfID);
CREATE INDEX IF NOT EXISTS ix_SocialPosts_EntityKey ON SocialPosts(EntityKey);
CREATE TRIGGER IF NOT EXISTS trg_SocialPosts_updated AFTER UPDATE ON SocialPosts FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE SocialPosts SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- Comments (Content): forum posts. EntityType 'SocialPosts', EntityID the topic.
-- Site columns: Status (Pending, Visible, Hidden, Deleted), EditedAt, LegacyID.
CREATE TABLE IF NOT EXISTS Comments (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL,
  EntityType TEXT NOT NULL,
  EntityID INTEGER NOT NULL,
  ParentCommentID INTEGER REFERENCES Comments(ID),
  Body TEXT NOT NULL,
  IsEdited BOOLEAN NOT NULL DEFAULT 0 CHECK (IsEdited IN (0, 1)),
  IsDeleted BOOLEAN NOT NULL DEFAULT 0 CHECK (IsDeleted IN (0, 1)),
  Status TEXT NOT NULL DEFAULT 'Visible',
  EditedAt DATETIME,
  LegacyID TEXT UNIQUE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_Comments_UserID ON Comments(UserID, Status);
CREATE INDEX IF NOT EXISTS ix_Comments_ParentCommentID ON Comments(ParentCommentID);
CREATE INDEX IF NOT EXISTS ix_Comments_Entity ON Comments(EntityType, EntityID, CreatedAt);
CREATE INDEX IF NOT EXISTS ix_Comments_Status ON Comments(Status, CreatedAt);
CREATE TRIGGER IF NOT EXISTS trg_Comments_updated AFTER UPDATE ON Comments FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE Comments SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- Attachments (Content): fans' contributions (a file in R2, a written piece or a link).
-- Site: EntityType, EntityID, FileName and FileURL are optional (written pieces and links have no file; a contribution
-- need not be about a record). FileURL is the R2 object key. Site columns: EntityKey, Kind (File, Text, Link), Title,
-- Rights, License, Body, LinkURL, Status (Draft, Pending, Approved, Rejected, Removed), ReviewNote, ReviewedByUserID,
-- ReviewedAt, LegacyID.
CREATE TABLE IF NOT EXISTS Attachments (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL,
  EntityType TEXT,
  EntityID INTEGER,
  EntityKey TEXT,
  Kind TEXT NOT NULL,
  Title TEXT NOT NULL,
  FileName TEXT,
  FileURL TEXT,
  MediaType TEXT,
  SizeBytes INTEGER NOT NULL DEFAULT 0,
  Checksum TEXT,
  Description TEXT,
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
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_Attachments_UserID ON Attachments(UserID);
CREATE INDEX IF NOT EXISTS ix_Attachments_Status ON Attachments(Status, CreatedAt);
CREATE INDEX IF NOT EXISTS ix_Attachments_EntityKey ON Attachments(EntityKey, Status);
CREATE TRIGGER IF NOT EXISTS trg_Attachments_updated AFTER UPDATE ON Attachments FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE Attachments SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- ModerationReports (Community)
-- Site: EntityType is Comments, SocialPosts, Attachments or Users; Reason adds 'Privacy' and 'Off-topic' (abuse is
-- 'Harassment'). EntityID is empty only for an old report whose target no longer exists; Site column LegacyTargetID
-- keeps its old id. Site column LegacyID.
CREATE TABLE IF NOT EXISTS ModerationReports (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  ReporterProfileID INTEGER REFERENCES Profiles(ID) ON DELETE SET NULL,
  EntityType TEXT NOT NULL,
  EntityID INTEGER,
  Reason TEXT NOT NULL,
  Details TEXT,
  Status TEXT NOT NULL DEFAULT 'Open',
  ReviewedByUserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL,
  ResolvedAt DATETIME,
  LegacyTargetID TEXT,
  LegacyID TEXT UNIQUE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_ModerationReports_ReporterProfileID ON ModerationReports(ReporterProfileID);
CREATE INDEX IF NOT EXISTS ix_ModerationReports_ReviewedByUserID ON ModerationReports(ReviewedByUserID);
CREATE INDEX IF NOT EXISTS ix_ModerationReports_Status ON ModerationReports(Status, CreatedAt);
CREATE TRIGGER IF NOT EXISTS trg_ModerationReports_updated AFTER UPDATE ON ModerationReports FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE ModerationReports SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- ---------------------------------------------------------------------------------------------------------------------
-- Site tables: nothing in commons covers these yet (listed for commons in the plan). Same conventions.

-- Passkeys. Only the public key is stored.
CREATE TABLE IF NOT EXISTS UserPasskeys (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER NOT NULL REFERENCES Users(ID) ON DELETE CASCADE,
  CredentialID TEXT NOT NULL UNIQUE,
  PublicKey TEXT NOT NULL,
  SignCount INTEGER NOT NULL DEFAULT 0,
  Transports TEXT,
  DeviceType TEXT,
  IsBackedUp BOOLEAN NOT NULL DEFAULT 0 CHECK (IsBackedUp IN (0, 1)),
  Nickname TEXT,
  LastUsedAt DATETIME,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_UserPasskeys_UserID ON UserPasskeys(UserID);
CREATE TRIGGER IF NOT EXISTS trg_UserPasskeys_updated AFTER UPDATE ON UserPasskeys FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE UserPasskeys SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- Google and Microsoft sign-ins linked to an account. Subject is the provider's stable user id (not a secret).
CREATE TABLE IF NOT EXISTS UserIdentities (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  UserID INTEGER NOT NULL REFERENCES Users(ID) ON DELETE CASCADE,
  Provider TEXT NOT NULL,
  Subject TEXT NOT NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (Provider, Subject)
);
CREATE INDEX IF NOT EXISTS ix_UserIdentities_UserID ON UserIdentities(UserID);
CREATE TRIGGER IF NOT EXISTS trg_UserIdentities_updated AFTER UPDATE ON UserIdentities FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE UserIdentities SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- Short-lived single-use values (passkey challenges, hashed email-link tokens, sign-in state, sign-up tickets).
-- Not copied from the old table: they expire within minutes.
CREATE TABLE IF NOT EXISTS AuthChallenges (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  ChallengeKey TEXT NOT NULL UNIQUE,
  Kind TEXT NOT NULL,
  DataJSON TEXT NOT NULL DEFAULT '{}',
  ExpiresAt DATETIME NOT NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_AuthChallenges_ExpiresAt ON AuthChallenges(ExpiresAt);

-- Fixed-window counters for rate limits. RateKey is e.g. "post:<user id>"; WindowStart is Unix seconds.
-- Not copied from the old table: windows last a day at most.
CREATE TABLE IF NOT EXISTS RateLimits (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  RateKey TEXT NOT NULL,
  WindowStart INTEGER NOT NULL,
  Count INTEGER NOT NULL DEFAULT 0,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (RateKey, WindowStart)
);
CREATE INDEX IF NOT EXISTS ix_RateLimits_WindowStart ON RateLimits(WindowStart);

-- Copyright (DMCA) notices. No account needed to send one.
CREATE TABLE IF NOT EXISTS TakedownNotices (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  SenderName TEXT NOT NULL,
  Organization TEXT,
  Email TEXT NOT NULL,
  WorkDescription TEXT NOT NULL,
  URLs TEXT NOT NULL,
  IsGoodFaithStatement BOOLEAN NOT NULL CHECK (IsGoodFaithStatement IN (0, 1)),
  IsAccuracyStatement BOOLEAN NOT NULL CHECK (IsAccuracyStatement IN (0, 1)),
  Signature TEXT NOT NULL,
  Status TEXT NOT NULL DEFAULT 'Open',
  Note TEXT,
  ResolvedAt DATETIME,
  LegacyID TEXT UNIQUE,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_TakedownNotices_Status ON TakedownNotices(Status, CreatedAt);
CREATE TRIGGER IF NOT EXISTS trg_TakedownNotices_updated AFTER UPDATE ON TakedownNotices FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE TakedownNotices SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- Vote counts per record, recounted from active members' Reactions after every change, so they never drift.
CREATE TABLE IF NOT EXISTS VoteTotals (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  EntityKey TEXT NOT NULL UNIQUE,
  UpCount INTEGER NOT NULL DEFAULT 0,
  DownCount INTEGER NOT NULL DEFAULT 0,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_VoteTotals_Net ON VoteTotals(UpCount - DownCount);

-- One row per record that has fallen below zero. Status: Open (waiting for Adam), Kept, Remove, Applied, Recovered
-- (see 0002 for what each means).
CREATE TABLE IF NOT EXISTS VoteAlerts (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  EntityKey TEXT NOT NULL UNIQUE,
  Title TEXT,
  Path TEXT,
  Status TEXT NOT NULL DEFAULT 'Open',
  UpCount INTEGER NOT NULL DEFAULT 0,
  DownCount INTEGER NOT NULL DEFAULT 0,
  TimesBelowZero INTEGER NOT NULL DEFAULT 1,
  OpenedAt DATETIME NOT NULL,
  EmailedAt DATETIME,
  DecidedByUserID INTEGER REFERENCES Users(ID) ON DELETE SET NULL,
  DecidedAt DATETIME,
  Note TEXT,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_VoteAlerts_Status ON VoteAlerts(Status, OpenedAt);
CREATE TRIGGER IF NOT EXISTS trg_VoteAlerts_updated AFTER UPDATE ON VoteAlerts FOR EACH ROW WHEN NEW.UpdatedAt = OLD.UpdatedAt
BEGIN UPDATE VoteAlerts SET UpdatedAt = CURRENT_TIMESTAMP WHERE ID = NEW.ID; END;

-- ---------------------------------------------------------------------------------------------------------------------
-- Copy every row from the old tables. Old Unix-millisecond times become UTC text with milliseconds.

INSERT OR IGNORE INTO Users (Email, DisplayName, AuthProvider, Role, Status, IsEmailVerified, WebAuthnUserID, LegacyID, CreatedAt, UpdatedAt)
SELECT u.email, u.display_name,
  COALESCE((SELECT upper(substr(i.provider, 1, 1)) || substr(i.provider, 2) FROM identities i WHERE i.user_id = u.id ORDER BY i.created_at LIMIT 1), CASE WHEN u.email IS NOT NULL THEN 'Email' ELSE 'Passkey' END),
  upper(substr(u.role, 1, 1)) || substr(u.role, 2), upper(substr(u.status, 1, 1)) || substr(u.status, 2), u.email_verified, u.id, u.id,
  strftime('%Y-%m-%d %H:%M:%f', u.created_at / 1000.0, 'unixepoch'), strftime('%Y-%m-%d %H:%M:%f', u.updated_at / 1000.0, 'unixepoch')
FROM legacy_users u ORDER BY u.created_at, u.id;

INSERT OR IGNORE INTO Profiles (UserID, Handle, DisplayName, Bio, ShowFavorites, CreatedAt, UpdatedAt)
SELECT N.ID, u.handle, u.display_name, NULLIF(u.bio, ''), u.show_favorites,
  strftime('%Y-%m-%d %H:%M:%f', u.created_at / 1000.0, 'unixepoch'), strftime('%Y-%m-%d %H:%M:%f', u.updated_at / 1000.0, 'unixepoch')
FROM legacy_users u JOIN Users N ON N.LegacyID = u.id ORDER BY N.ID;

INSERT OR IGNORE INTO UserPasskeys (UserID, CredentialID, PublicKey, SignCount, Transports, DeviceType, IsBackedUp, Nickname, LastUsedAt, CreatedAt)
SELECT N.ID, p.id, p.public_key, p.counter, NULLIF(p.transports, ''), NULLIF(p.device_type, ''), p.backed_up, NULLIF(p.nickname, ''),
  strftime('%Y-%m-%d %H:%M:%f', p.last_used_at / 1000.0, 'unixepoch'), strftime('%Y-%m-%d %H:%M:%f', p.created_at / 1000.0, 'unixepoch')
FROM passkeys p JOIN Users N ON N.LegacyID = p.user_id ORDER BY p.created_at;

INSERT OR IGNORE INTO UserIdentities (UserID, Provider, Subject, CreatedAt)
SELECT N.ID, i.provider, i.subject, strftime('%Y-%m-%d %H:%M:%f', i.created_at / 1000.0, 'unixepoch')
FROM identities i JOIN Users N ON N.LegacyID = i.user_id ORDER BY i.created_at;

INSERT OR IGNORE INTO Sessions (UserID, DeviceName, Platform, StartedAt, LastSeenAt, SessionHash, ExpiresAt, CreatedAt)
SELECT N.ID, NULLIF(s.label, ''), 'Web', strftime('%Y-%m-%d %H:%M:%f', s.created_at / 1000.0, 'unixepoch'), strftime('%Y-%m-%d %H:%M:%f', s.seen_at / 1000.0, 'unixepoch'),
  s.id_hash, strftime('%Y-%m-%d %H:%M:%f', s.expires_at / 1000.0, 'unixepoch'), strftime('%Y-%m-%d %H:%M:%f', s.created_at / 1000.0, 'unixepoch')
FROM legacy_sessions s JOIN Users N ON N.LegacyID = s.user_id ORDER BY s.created_at;

INSERT OR IGNORE INTO Lists (UserID, ListKey, Name, ListType, Visibility, CreatedAt)
SELECT N.ID, k.column1, k.column2, k.column3, 'Private', N.CreatedAt
FROM Users N CROSS JOIN (VALUES ('favorite', 'Favorites', 'Favorites'), ('later', 'Watch, read or hear later', 'Watchlist'), ('watched', 'Watched, read or heard', 'Checklist'), ('owned', 'Owned', 'Other'), ('wanted', 'Wanted', 'Wishlist')) k
ORDER BY N.ID;

INSERT OR IGNORE INTO ListItems (ListID, EntityType, EntityKey, AddedOn, CreatedAt)
SELECT L.ID, substr(li.item_key, 1, instr(li.item_key, '/') - 1), li.item_key, li.added_on, li.added_on || ' 00:00:00.000'
FROM list_items li JOIN Users N ON N.LegacyID = li.user_id JOIN Lists L ON L.UserID = N.ID AND L.ListKey = li.list ORDER BY li.added_on;

INSERT OR IGNORE INTO Feedback (UserID, FeedbackType, Title, Message, PageURL, Sources, WantsCredit, Status, ReviewNote, ReviewedByUserID, ReviewedAt, LegacyID, CreatedAt)
SELECT (SELECT ID FROM Users WHERE LegacyID = s.user_id), CASE s.kind WHEN 'new' THEN 'New Record' WHEN 'correction' THEN 'Correction' ELSE 'Suggestion' END,
  s.title, s.body, NULLIF(s.page_url, ''), NULLIF(s.sources, ''), s.credit, CASE s.status WHEN 'accepted' THEN 'Done' WHEN 'declined' THEN 'Declined' ELSE 'New' END,
  NULLIF(s.review_note, ''), (SELECT ID FROM Users WHERE LegacyID = s.reviewed_by), strftime('%Y-%m-%d %H:%M:%f', s.reviewed_at / 1000.0, 'unixepoch'), s.id,
  strftime('%Y-%m-%d %H:%M:%f', s.created_at / 1000.0, 'unixepoch')
FROM suggestions s ORDER BY s.created_at;

INSERT OR IGNORE INTO Attachments (UserID, EntityType, EntityKey, Kind, Title, FileName, FileURL, MediaType, SizeBytes, Description, Rights, License, Body, LinkURL, Status, ReviewNote, ReviewedByUserID, ReviewedAt, LegacyID, CreatedAt)
SELECT (SELECT ID FROM Users WHERE LegacyID = a.user_id), NULLIF(substr(a.item_key, 1, instr(a.item_key, '/') - 1), ''), NULLIF(a.item_key, ''),
  upper(substr(a.kind, 1, 1)) || substr(a.kind, 2), a.title, NULLIF(a.filename, ''), NULLIF(a.r2_key, ''), NULLIF(a.media_type, ''), a.size, NULLIF(a.description, ''),
  a.rights, NULLIF(a.license, ''), NULLIF(a.body, ''), NULLIF(a.link_url, ''), upper(substr(a.status, 1, 1)) || substr(a.status, 2), NULLIF(a.review_note, ''),
  (SELECT ID FROM Users WHERE LegacyID = a.reviewed_by), strftime('%Y-%m-%d %H:%M:%f', a.reviewed_at / 1000.0, 'unixepoch'), a.id,
  strftime('%Y-%m-%d %H:%M:%f', a.created_at / 1000.0, 'unixepoch')
FROM uploads a ORDER BY a.created_at;

INSERT OR IGNORE INTO Communities (Name, Slug, Description, SortOrder)
SELECT c.title, c.id, c.description, c.sort FROM forum_categories c ORDER BY c.sort;

INSERT OR IGNORE INTO SocialPosts (ProfileID, CommunityID, Title, IsPinned, PostedAt, Status, IsLocked, PostCount, LastPostAt, EntityKey, LegacyID, CreatedAt)
SELECT (SELECT P.ID FROM Profiles P JOIN Users N ON N.ID = P.UserID WHERE N.LegacyID = t.user_id), (SELECT ID FROM Communities WHERE Slug = t.category_id),
  t.title, t.pinned, strftime('%Y-%m-%d %H:%M:%f', t.created_at / 1000.0, 'unixepoch'), upper(substr(t.status, 1, 1)) || substr(t.status, 2), t.locked, t.post_count,
  strftime('%Y-%m-%d %H:%M:%f', t.last_post_at / 1000.0, 'unixepoch'), NULLIF(t.item_key, ''), t.id, strftime('%Y-%m-%d %H:%M:%f', t.created_at / 1000.0, 'unixepoch')
FROM topics t ORDER BY t.created_at;

INSERT OR IGNORE INTO Comments (UserID, EntityType, EntityID, Body, IsEdited, IsDeleted, Status, EditedAt, LegacyID, CreatedAt)
SELECT (SELECT ID FROM Users WHERE LegacyID = p.user_id), 'SocialPosts', T.ID, p.body, p.edited_at IS NOT NULL, p.status = 'deleted',
  upper(substr(p.status, 1, 1)) || substr(p.status, 2), strftime('%Y-%m-%d %H:%M:%f', p.edited_at / 1000.0, 'unixepoch'), p.id,
  strftime('%Y-%m-%d %H:%M:%f', p.created_at / 1000.0, 'unixepoch')
FROM posts p JOIN SocialPosts T ON T.LegacyID = p.topic_id ORDER BY p.created_at;

INSERT OR IGNORE INTO ModerationReports (ReporterProfileID, EntityType, EntityID, Reason, Details, Status, ReviewedByUserID, ResolvedAt, LegacyTargetID, LegacyID, CreatedAt)
SELECT (SELECT P.ID FROM Profiles P JOIN Users N ON N.ID = P.UserID WHERE N.LegacyID = r.reporter_id),
  CASE r.target_type WHEN 'post' THEN 'Comments' WHEN 'topic' THEN 'SocialPosts' WHEN 'upload' THEN 'Attachments' ELSE 'Users' END,
  CASE r.target_type WHEN 'post' THEN (SELECT ID FROM Comments WHERE LegacyID = r.target_id) WHEN 'topic' THEN (SELECT ID FROM SocialPosts WHERE LegacyID = r.target_id)
    WHEN 'upload' THEN (SELECT ID FROM Attachments WHERE LegacyID = r.target_id) ELSE (SELECT ID FROM Users WHERE LegacyID = r.target_id) END,
  CASE r.reason WHEN 'abuse' THEN 'Harassment' WHEN 'off-topic' THEN 'Off-topic' ELSE upper(substr(r.reason, 1, 1)) || substr(r.reason, 2) END,
  NULLIF(r.note, ''), CASE r.status WHEN 'actioned' THEN 'Action Taken' WHEN 'dismissed' THEN 'Dismissed' ELSE 'Open' END,
  (SELECT ID FROM Users WHERE LegacyID = r.resolved_by), strftime('%Y-%m-%d %H:%M:%f', r.resolved_at / 1000.0, 'unixepoch'), r.target_id, r.id,
  strftime('%Y-%m-%d %H:%M:%f', r.created_at / 1000.0, 'unixepoch')
FROM reports r ORDER BY r.created_at;

INSERT OR IGNORE INTO TakedownNotices (SenderName, Organization, Email, WorkDescription, URLs, IsGoodFaithStatement, IsAccuracyStatement, Signature, Status, Note, ResolvedAt, LegacyID, CreatedAt)
SELECT d.name, NULLIF(d.organization, ''), d.email, d.work, d.urls, d.statement_good_faith, d.statement_accurate, d.signature,
  upper(substr(d.status, 1, 1)) || substr(d.status, 2), NULLIF(d.note, ''), strftime('%Y-%m-%d %H:%M:%f', d.resolved_at / 1000.0, 'unixepoch'), d.id,
  strftime('%Y-%m-%d %H:%M:%f', d.created_at / 1000.0, 'unixepoch')
FROM takedowns d ORDER BY d.created_at;

INSERT OR IGNORE INTO AuditEvents (UserID, Action, EntityType, EntityKey, Summary, Note, OccurredAt, LegacyID, CreatedAt)
SELECT (SELECT ID FROM Users WHERE LegacyID = a.actor_id), 'Update', a.target_type, a.target_id, a.action, NULLIF(a.note, ''),
  strftime('%Y-%m-%d %H:%M:%f', a.at / 1000.0, 'unixepoch'), a.id, strftime('%Y-%m-%d %H:%M:%f', a.at / 1000.0, 'unixepoch')
FROM audit_log a ORDER BY a.id;

INSERT OR IGNORE INTO Reactions (UserID, EntityType, EntityKey, Reaction, CreatedAt, UpdatedAt)
SELECT N.ID, substr(v.item_key, 1, instr(v.item_key, '/') - 1), v.item_key, CASE v.value WHEN 1 THEN 'Up' ELSE 'Down' END,
  strftime('%Y-%m-%d %H:%M:%f', v.created_at / 1000.0, 'unixepoch'), strftime('%Y-%m-%d %H:%M:%f', v.updated_at / 1000.0, 'unixepoch')
FROM votes v JOIN Users N ON N.LegacyID = v.user_id ORDER BY v.created_at;

INSERT OR IGNORE INTO VoteTotals (EntityKey, UpCount, DownCount, UpdatedAt)
SELECT t.item_key, t.up, t.down, strftime('%Y-%m-%d %H:%M:%f', t.updated_at / 1000.0, 'unixepoch') FROM vote_totals t ORDER BY t.item_key;

INSERT OR IGNORE INTO VoteAlerts (EntityKey, Title, Path, Status, UpCount, DownCount, TimesBelowZero, OpenedAt, EmailedAt, DecidedByUserID, DecidedAt, Note)
SELECT a.item_key, NULLIF(a.title, ''), NULLIF(a.path, ''), upper(substr(a.status, 1, 1)) || substr(a.status, 2), a.up, a.down, a.times,
  strftime('%Y-%m-%d %H:%M:%f', a.opened_at / 1000.0, 'unixepoch'), strftime('%Y-%m-%d %H:%M:%f', a.emailed_at / 1000.0, 'unixepoch'),
  (SELECT ID FROM Users WHERE LegacyID = a.decided_by), strftime('%Y-%m-%d %H:%M:%f', a.decided_at / 1000.0, 'unixepoch'), NULLIF(a.note, '')
FROM vote_alerts a ORDER BY a.opened_at;
