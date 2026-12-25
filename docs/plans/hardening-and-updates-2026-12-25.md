# Hardening, quicker updates, and income: 2026-12-25

Adam asked where the site stands, how to harden it and its connections, how to streamline updates, and whether it can earn
income (half to go to the Rod Serling Memorial Foundation). He chose **"Stay non-commercial, earn elsewhere"** the same day.

## Steps, one pull request each

| # | Step | Passes when |
|---|---|---|
| 1 | Hardening in the code | `scripts/e2e/sign-in-state.mjs` passes, and fails without the change; `npm audit` finds nothing; `/.well-known/security.txt` is live |
| 2 | A blog | Adam pastes a draft, and it is live, linked and in search without anyone touching a template |
| 3 | A faster check for text-only changes, and one command that makes a record with its review decision | A text-only pull request finishes in under half today's 8 to 10 minutes and still runs the data, build and site checks |
| 4 | Accepted fan suggestions become work | An accepted suggestion reaches the editing queue without retyping |

Steps 1 (pull request 267) and 2 to 4 (pull request 269) are done, except that the first post waits for Adam.

Cost of all four: $0. None writes to the live database.

## Decided here (Adam reviews later)

- The blog's link sits in the footer beside About, not in the seven-group menu, which is Adam's. It appears with the first post.
- `/blog/` used to redirect home, as the old WordPress address did; that redirect is gone.
- No online editor: it would need a key that can write to the repository, kept in a browser. Drafts come through the project thread.
- Workflow steps stay on version tags, not fingerprints, because those repositories can't be read from here. Dependabot can pin them later.
- Income stays off the site. CBS owns the rights to the name ([the foundation's own answer](https://rodserling.com/faqs)), and a domain panel asks that a
  fan site be "genuinely noncommercial" ([D2020-2461](https://wipo.int/amc/en/domains/decisions/text/2020/d2020-2461.html)). Advertising a share for charity needs a
  written contract with it in New York ([guide](https://labyrinthinc.com/cause-marketing-commercial-co-venture-guide-new-york/)). A lawyer should confirm both before anyone relies on them.

## Waiting on Adam

- Approve or change the first blog post, a draft in his name: `src/content/blog/why-this-site-exists.md`.
- Settings in Cloudflare and GitHub, sent to him with exact clicks once step 1 is live.

## Found, for later

- None.
