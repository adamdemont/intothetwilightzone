-- From commons 1.12.1: changes to tables this app copied. Edit before applying if this app needs something different.
-- Attachments (your copy: commons 1.0.0)
-- EntityKey: already in this app
-- EntityID is now optional in commons (your copy can keep requiring it; `npx commons rebuild Attachments` relaxes it, keeping rows)
-- new rule (SQLite can't add it to an existing table; enforce in the app): exactly one of EntityID, EntityKey

-- AuditEvents (your copy: commons 1.0.0)
-- EntityKey: already in this app
-- new rule (SQLite can't add it to an existing table; enforce in the app): at most one of EntityID, EntityKey

-- Comments (your copy: commons 1.0.0)
ALTER TABLE Comments ADD COLUMN EntityKey TEXT CHECK (((EntityID IS NOT NULL) + (EntityKey IS NOT NULL)) = 1);
-- EntityID is now optional in commons (your copy can keep requiring it; `npx commons rebuild Comments` relaxes it, keeping rows)

-- ListItems (your copy: commons 1.0.0)
-- EntityKey: already in this app
-- new rule (SQLite can't add it to an existing table; enforce in the app): at most one of EntityID, EntityKey

-- ModerationReports (your copy: commons 1.0.0)
-- Site: at most one, not exactly one: a report on a target deleted before 0003 keeps neither (LegacyTargetID says what it was).
ALTER TABLE ModerationReports ADD COLUMN EntityKey TEXT CHECK (((EntityID IS NOT NULL) + (EntityKey IS NOT NULL)) <= 1);
-- EntityID is now optional in commons (your copy can keep requiring it; `npx commons rebuild ModerationReports` relaxes it, keeping rows)

-- Reactions (your copy: commons 1.0.0)
-- EntityKey: already in this app
CREATE UNIQUE INDEX IF NOT EXISTS ux_Reactions_UserID_EntityType_EntityKey_Reaction ON Reactions(UserID, EntityType, EntityKey, Reaction) WHERE UserID IS NOT NULL AND EntityType IS NOT NULL AND EntityKey IS NOT NULL AND Reaction IS NOT NULL;
-- EntityID is now optional in commons (your copy can keep requiring it; `npx commons rebuild Reactions` relaxes it, keeping rows)
-- new rule (SQLite can't add it to an existing table; enforce in the app): exactly one of EntityID, EntityKey

-- Users (your copy: commons 1.0.0)
-- AuthProvider options, new: Passkey (options aren't enforced in SQL; update the app's lists)
-- Role options, new: Moderator (options aren't enforced in SQL; update the app's lists)
-- Email is now optional in commons (your copy can keep requiring it; `npx commons rebuild Users` relaxes it, keeping rows)
