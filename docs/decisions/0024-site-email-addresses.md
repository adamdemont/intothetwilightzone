# 0024 The site's email addresses

**Date:** 2026-12-10. **Decided by:** Adam (he set up three Microsoft 365 shared mailboxes on 2026-12-10 and said what
each is for); Claude placed them on the site. Plan: docs/plans/site-email-2026-12-10.md.

## Decision

| Address | For | Shown on |
| --- | --- | --- |
| help@intothetwilightzone.com | Questions, help with an account or signing in, feedback, appeals of moderation decisions | About (Contact), Terms (moderation, contact), Your account (sign-in panel), the suspended-account message; Reply-To of every email the site sends |
| privacy@intothetwilightzone.com | Privacy and legal requests | About (Contact), Privacy notice (rights, children, contact), Terms (contact) |
| dmca@intothetwilightzone.com | Copyright notices and counter-notices to the designated agent | About (Contact), Copyright page (agent, removed by mistake, form switched off) |
| admin@intothetwilightzone.com | Accounts, billing, registrars, Cloudflare | Never shown on the site |

- The addresses live in one file, `src/lib/site-email.ts`; pages import them and never spell them out. The server
  keeps `HELP_EMAIL` in `server/env.ts` for the Reply-To and its messages.
- dmca@ stays on the copyright page because it is the address the designated-agent process already uses and it still
  delivers (to the admin@ mailbox).
- The footer gains a **Contact** link to About › Contact and corrections.
- Sign-in emails keep coming **from** `EMAIL_FROM` (signin@, no mailbox) through the sending service already set up;
  they now carry **Reply-To: help@** (override with `EMAIL_REPLY_TO`), so a fan who replies reaches a person.
- Website sending: Adam's rule is Cloudflare Email Sending only, never Email Routing (Routing would take the domain's
  MX from Microsoft 365). Moving the sign-in emails from Resend to Email Sending is waiting on Adam (see the plan).
