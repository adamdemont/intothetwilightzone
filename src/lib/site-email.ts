// The site's public email addresses: one place, so pages never spell them out (decision 0024).
// All three are Microsoft 365 shared mailboxes Adam set up on 2026-12-10; replies go out from the same address.
// admin@ (accounts, billing, registrars, Cloudflare) is never shown on the site.
// server/env.ts holds HELP_EMAIL again as the Reply-To of the emails the site sends; change both together.

/** Questions, help with an account, feedback, appeals of moderation decisions. */
export const HELP_EMAIL = 'help@intothetwilightzone.com';
/** Privacy and legal requests: personal data, the privacy notice, the terms of use. */
export const PRIVACY_EMAIL = 'privacy@intothetwilightzone.com';
/** Copyright notices and counter-notices for the designated DMCA agent (registered 2026-11-25). */
export const DMCA_EMAIL = 'dmca@intothetwilightzone.com';
