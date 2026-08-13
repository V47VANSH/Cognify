# Security

## Reporting a vulnerability

Please do not open a public issue for security problems. Use GitHub's
[private vulnerability reporting](https://github.com/V47VANSH/Cognify/security/advisories/new)
instead, and include the affected endpoint, what an attacker can achieve, and
steps to reproduce.

## Handling secrets

No credential belongs in the repository. Configuration is documented in
[`.env.example`](.env.example) with placeholder values; real values go in
`.env.local`, which is git-ignored.

If you commit a secret by accident, **rotate it at the provider immediately**.
Removing the file in a later commit does not help: the value stays reachable in
the git history and in every clone that already exists.

## Security model

Access control is the product, so the rules are written down rather than left
implicit. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for detail.

- **Private by default.** `src/middleware.ts` requires a Clerk session for every
  route except the landing page and Clerk's own endpoints.
- **Identity comes from the session.** No endpoint reads the acting user's id
  from request input.
- **Restricted URLs are redacted server-side.** A link the viewer may not open is
  replaced with `null` before the response is serialised, so it never reaches the
  browser.
- **Access is granted only through an approval.** There is no endpoint that adds
  a user to a dataset's allow-list on its own; it happens as part of a request
  decision, which verifies the caller is both the recipient and the post author.
- **Chat is participant-scoped.** Every chat endpoint goes through one shared
  membership check, and the realtime server requires a short-lived signed token
  before joining a room.
- **Input is validated and bounded.** Types, enums, string lengths and URL
  schemes are checked at the edge; internal errors are logged but never returned.

## Known gaps

This is a student project, and these are not implemented:

- No rate limiting on any endpoint.
- No audit log of access grants beyond the request record itself.
- Data samples are stored as base64 data URLs on the post document rather than in
  object storage, which bounds their practical size.
- Nothing prevents a user from re-sharing a link after being granted access;
  Cognify controls access to the link, not to the data behind it.
