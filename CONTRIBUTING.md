# Contributing

Thanks for taking an interest in Cognify. This document covers how to get set
up and what is expected of a change.

## Getting set up

Follow [Getting started](README.md#getting-started) in the README. You need
Node 20+, a MongoDB database and a Clerk application; the Hugging Face token is
optional.

## Before you open a pull request

Run the same checks CI runs:

```bash
npm run verify
```

That is formatting, linting, type-checking and a production build. All four must
pass.

## Working on the code

A few conventions worth knowing, explained in more depth in
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md):

- **Never take the acting user's identity from request input.** Use
  `requireUser()`. If a handler needs to know who is calling, that comes from
  the session, never from a body field or query parameter.
- **New routes are private by default.** `src/middleware.ts` protects everything
  not on the public list. Only add a route there if it genuinely must work
  signed out.
- **Do not serialise Mongoose documents directly.** Add or reuse a serializer in
  `src/lib/api/serialize.ts` so that only intended fields are exposed.
- **Components do not call `fetch`.** Add a method to `src/lib/api/client.ts`.
- **No hard-coded colours.** Use the design tokens from `src/app/globals.css`
  via Tailwind (`bg-card`, `text-muted-foreground`, and so on) so dark mode keeps
  working.
- **Handle the three states.** Anything that loads data needs a loading, empty
  and error state. `src/components/ui/Feedback.tsx` has primitives for all three.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org):

```
feat(feed): paginate results
fix(chat): scroll to the newest message on open
docs: explain the room token flow
```

Explain _why_ in the body when the reason is not obvious from the diff.

## Reporting bugs

Open an issue with what you expected, what happened, and the steps to reproduce.
For anything security-related, read [`SECURITY.md`](SECURITY.md) first — please
do not open a public issue.
