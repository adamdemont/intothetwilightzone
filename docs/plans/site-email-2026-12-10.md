# Use the new site email addresses

**Date:** 2026-12-10. **Approved by Adam:** his message of 2026-12-10 23:12 UTC listing the shared mailboxes
(admin@, privacy@, help@) and what each is for; "use [privacy@] in Privacy Policy/Terms", help@ "for user support and
contact/feedback forms", and "for sending from the website, use Cloudflare Email Sending only, never Email Routing".

## Steps (one pull request)

1. Audit every email address shown or used on the site, in the server code, in config and in the docs.
2. Put the addresses in `src/lib/site-email.ts` and use them on About, Privacy, Terms, Copyright and Your account.
3. Reply-To help@ on the emails the site sends; the suspended-account message names help@.
4. Footer link "Contact"; decision 0024; release notes; ACCOUNTS_SETUP and DEPLOY name the mailboxes.

## Acceptance checks

- [x] No page says "use the contact details on the About page" without the About page actually listing an address.
- [x] help@ and privacy@ appear as mailto links where the table in decision 0024 says, and nowhere else.
- [x] admin@ appears nowhere on the built site.
- [x] dmca@ still on /copyright/.
- [x] All CI checks pass; About, Privacy, Terms, Copyright and Your account seen at 1440 and 320 px.

## Audit (2026-12-10)

Addresses found before this change: dmca@ on /copyright/ (kept); signin@ as `EMAIL_FROM` in docs/ACCOUNTS_SETUP.md
(a send-only address, kept); placeholders in wrangler.example.toml and test seeds (example.test, kept); two
photographers' addresses in data/images/images.yaml credits (their own published contact, not ours; not shown on
pages, kept); the Linden Hill font licence author's address (kept, licence text). No contact or feedback form on the
site sends email: corrections go to GitHub issues or /contribute/suggest/ (review queue), copyright notices to the
moderation queue.

## Decided here (Adam reviews later)

- help@ also takes appeals of moderation decisions and sign-in trouble; privacy@ takes questions about the terms.
- Footer "Contact" link to /about/#contact rather than a separate contact page.
- Privacy notice and terms "Last updated" moved to 10 December 2026 (contact details changed, nothing else).

## Waiting on Adam

- Whether sign-in emails move from Resend to Cloudflare Email Sending. Email Sending (beta) sends to any address only on
  Workers Paid ($5 a month, 3,000 emails included); on Workers Free it sends only to addresses verified in the account,
  so fans' sign-in links would fail. Its Pages Functions support is not documented. Recommendation: keep Resend (free)
  until the site can fund Workers Paid, and keep Email Routing off. The code already accepts either.

## Found, for later

- None.
