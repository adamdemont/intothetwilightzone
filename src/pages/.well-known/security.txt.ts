// Where to report a security problem (RFC 9116). The standard asks for an end date under a year away, so it is set at
// build time; the site is rebuilt several times a day.
import type { APIRoute } from 'astro';
import { HELP_EMAIL } from '../../lib/site-email';

export const GET: APIRoute = ({ site }) => {
  const now = new Date();
  const expires = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 6, 1)).toISOString().replace('.000', '');
  const lines = [`Contact: mailto:${HELP_EMAIL}`, `Expires: ${expires}`, 'Preferred-Languages: en', `Canonical: ${new URL('/.well-known/security.txt', site)}`];
  return new Response(`${lines.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
