#!/usr/bin/env python3
"""Four local test members with sessions for the fan votes end-to-end checks (docs/plans/fan-votes.md).

  cp wrangler.example.toml wrangler.toml && echo 'VOTE_ALERT_EMAIL = "editor@example.test"' >> wrangler.toml
  npm run build:preview && npx wrangler d1 migrations apply intothetwilightzone --local
  python3 scripts/e2e/votes-seed.py > /tmp/seed.sql && npx wrangler d1 execute intothetwilightzone --local --file /tmp/seed.sql
  npx wrangler pages dev dist --port 8788 &
  node scripts/e2e/votes-api.mjs              # on a fresh database
  node scripts/e2e/votes-ui.cjs <screenshot dir>   # on a fresh database (re-seed first)

Local only: the session tokens are fixed ("tok-<handle>").
"""
import hashlib, time
from datetime import datetime, timezone

def ts(ms):
    return datetime.fromtimestamp(ms / 1000, timezone.utc).strftime("%Y-%m-%d %H:%M:%S.") + f"{int(ms % 1000):03d}"

t = int(time.time() * 1000)
exp = t + 30 * 86400000
# Each member's old-style text id is kept as LegacyID (as migration 0003 does for real members), so the tests also prove
# that ids from before the move to commons tables still work.
for uid, h, role in [("uadmin00000001", "adam", "Admin"), ("umemberb000001", "bea", "Member"), ("umemberc000001", "cal", "Member"), ("umemberd000001", "dot", "Member")]:
    print(f"INSERT INTO Users (DisplayName, AuthProvider, Role, WebAuthnUserID, LegacyID, CreatedAt, UpdatedAt) VALUES ('{h.title()}', 'Passkey', '{role}', '{uid}', '{uid}', '{ts(t)}', '{ts(t)}');")
    print(f"INSERT INTO Profiles (UserID, Handle, DisplayName, CreatedAt, UpdatedAt) SELECT ID, '{h}', '{h.title()}', '{ts(t)}', '{ts(t)}' FROM Users WHERE LegacyID = '{uid}';")
    tok = "tok-" + h
    print(f"INSERT INTO Sessions (SessionHash, UserID, DeviceName, StartedAt, LastSeenAt, ExpiresAt) SELECT '{hashlib.sha256(tok.encode()).hexdigest()}', ID, 'test', '{ts(t)}', '{ts(t)}', '{ts(exp)}' FROM Users WHERE LegacyID = '{uid}';")
