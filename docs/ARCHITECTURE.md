# Architecture

How Cognify is put together, and why the security-sensitive parts are shaped the
way they are.

## Overview

Two processes run side by side:

```
┌────────────────────────────────────────────┐
│  Next.js (port 3000)                       │
│                                            │
│  Browser  ──►  middleware (Clerk)          │
│                    │                       │
│                    ▼                       │
│                route handlers ──► MongoDB  │
│                    │                       │
│                    └──► Hugging Face API   │
└────────────────────────────────────────────┘
                     │ signed room token
                     ▼
┌────────────────────────────────────────────┐
│  Socket.IO (port 3001) — relay only,       │
│  no database access                        │
└────────────────────────────────────────────┘
```

The Next.js app owns all state. The socket server is a dumb relay that never
touches the database and never decides who may read what.

## Authentication

Clerk owns identity. `src/middleware.ts` protects everything except the landing
page and Clerk's own endpoints, so **a new route is private unless it is
explicitly added to the public list** — the safe default.

Inside a handler, the acting user comes from `requireUser()`
(`src/lib/auth.ts`), which reads the Clerk session and resolves the local
`User` document. No handler accepts an actor id from the request body or query
string. This is the single most important rule in the codebase: a client
controls its input, so input can never establish who someone is.

A Clerk account and a Cognify profile are separate. A user who has authenticated
but not completed onboarding has no `User` document yet; `requireUser()` returns
404 and the UI routes them to `/onboarding`.

## Access control

A post has an `accessLevel` of `public` or `restricted`, and carries a list of
`dataLinks`. Each link has its own `allowedUsers` array.

The rule lives in exactly one function, `canViewLink()` in
`src/lib/api/serialize.ts`:

> A viewer may open a link if the post is public, **or** they are the author,
> **or** they appear in that link's `allowedUsers`.

Two properties matter:

1. **Redaction happens server-side.** `toPostDetail()` replaces `url` with
   `null` for links the viewer cannot open. The URL never enters the response
   body, so it cannot be recovered from devtools or the network tab. (The
   previous implementation sent every URL and hid them with a CSS blur.)
2. **Granting access is not a standalone operation.** There is no endpoint that
   simply adds a user to an allow-list. The only way in is
   `PATCH /api/requests/[requestId]` with `status: "accepted"`, which first
   verifies that the caller is the request's recipient _and_ the post's author,
   then updates the status and the allow-list together.

## Realtime chat

The socket server cannot see the Clerk session, so it cannot check chat
membership itself. Rather than trusting the client, membership is verified where
the session and database are available, and the result is passed along as a
short-lived signed token:

1. The browser calls `POST /api/chats/[chatId]/token`. That handler runs
   `requireChatMembership()` and, on success, returns an HMAC-signed token
   containing the chat id, user id and a 5-minute expiry.
2. The browser presents the token in `join_chat`. The socket server verifies the
   signature with the shared secret (`SOCKET_SHARED_SECRET`) and only then joins
   the room.
3. `send_message` only relays into rooms the socket has already joined.

Messages are persisted through the authenticated HTTP API, not the socket, so
the database stays the source of truth and the socket is purely a delivery
optimisation. If the socket server is down, chat still works — messages just do
not stream live.

## Search

`rankTagsForQuery()` (`src/lib/search.ts`) sends the user's query and every tag
on the platform to a Hugging Face sentence-similarity model, keeps the tags
scoring above a threshold, and returns them ranked. The client feeds those tags
to `GET /api/posts?tags=…`, which orders results by the best-matching tag.

Every failure path — no API key, timeout, cold model, unexpected response shape,
or a semantic run that matched nothing — degrades to substring keyword matching
rather than surfacing an error. Search is a feature that should never hard-fail.

## Error handling

Route handlers throw `ApiError(status, message)` and are wrapped in
`handleRoute()`, which converts those into JSON responses. Anything else becomes
a generic 500 with the details logged server-side only, so internal messages and
stack traces are never returned to clients.

## Data model

| Model           | Purpose                                                  |
| --------------- | -------------------------------------------------------- |
| `User`          | Local profile keyed by `clerkId`; role and interest tags |
| `Tag`           | Normalised topic, lowercase and unique                   |
| `Post`          | A dataset announcement or a data request, with its links |
| `AccessRequest` | One user asking another for access to a post             |
| `Chat`          | Two participants and an embedded message array           |

### Migrating from the pre-1.0 schema

The original schemas used `strict: false` with inconsistent casing. The
TypeScript models normalise this, which is a **breaking change for existing
data**. If you have documents from an earlier version:

| Collection                                          | Old field                               | New field                           |
| --------------------------------------------------- | --------------------------------------- | ----------------------------------- |
| `posts`                                             | `Type` (`announceRepo` / `dataRequest`) | `type` (`announcement` / `request`) |
| `posts`                                             | `AccessLevel`                           | `accessLevel`                       |
| `posts`                                             | `dataLink`                              | `dataLinks`                         |
| `posts`                                             | `dataLink[].datalink`                   | `dataLinks[].url`                   |
| `posts`                                             | `dataLink[].AccessUsers`                | `dataLinks[].allowedUsers`          |
| `chats`                                             | `messages[].sender_id`                  | `messages[].sender`                 |
| `chats`                                             | `messages[].message`                    | `messages[].body`                   |
| `chats`                                             | `messages[].sent_at`                    | `messages[].sentAt`                 |
| `requests` (collection renamed to `accessrequests`) | —                                       | —                                   |

A fresh database is the simplest path for a development setup.

## Conventions

- API responses are DTOs defined in `src/lib/types.ts`. Mongoose documents never
  cross the network directly; serializers in `src/lib/api/serialize.ts` decide
  what is safe to expose.
- Components never call `fetch` directly. They go through the typed client in
  `src/lib/api/client.ts`, so request shapes stay in sync with the server.
- Colours are never hard-coded. Everything resolves to a design token defined in
  `src/app/globals.css` and exposed through Tailwind.
