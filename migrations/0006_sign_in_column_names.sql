-- Renames the site's own sign-in columns to the names commons 1.12 gave the same tables (Adam, 2026-12-15 13:37 UTC):
-- RateLimits uses LimitKey, AuthChallenges stores ChallengeHash. 0008 adds the columns commons has and the site lacked.
-- Site: AuthChallenges keeps its own Kind column (passkey-reg, passkey-auth, email-link, signup, google, microsoft)
-- beside commons' Purpose, because a challenge is only accepted for the step it was made for.
ALTER TABLE UserPasskeys RENAME COLUMN Nickname TO Name;
ALTER TABLE UserIdentities RENAME COLUMN Subject TO ProviderUserID;
ALTER TABLE RateLimits RENAME COLUMN RateKey TO LimitKey;
ALTER TABLE AuthChallenges RENAME COLUMN ChallengeKey TO ChallengeHash;
