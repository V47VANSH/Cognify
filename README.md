<div align="center">

<img src="public/logo.png" alt="Cognify" width="88" />

# Cognify

**A data-sharing marketplace where access is the point, not an afterthought.**

Publish datasets, discover them with semantic search, and decide exactly who can open each link.

[![CI](https://github.com/V47VANSH/Cognify/actions/workflows/ci.yml/badge.svg)](https://github.com/V47VANSH/Cognify/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)

</div>

---

## What it does

Most places you can put a dataset force a binary choice: publish it to the whole
internet, or email it around privately. Cognify sits in between. Every dataset
link carries an explicit access policy, and restricted links are released
per-person, after the owner approves a request they can read and reply to.

|                     |                                                                                                                                                                                   |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Semantic search** | Describe what you need in plain language. Queries are embedded and matched against every topic on the platform by meaning, with a keyword fallback when the model is unavailable. |
| **Access control**  | Publish a link as public, or keep it restricted and approve requesters individually. Locked URLs are stripped server-side and never reach the browser.                            |
| **Data requests**   | Cannot find something? Post a request and let others contribute links that answer it.                                                                                             |
| **Real-time chat**  | Negotiate terms, formats and attribution before any data changes hands.                                                                                                           |

## Screenshots

> The screenshots below predate the interface rewrite and are being replaced.

| Feed & semantic search                                                                              | Post detail                                                                                       |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| ![Semantic search](https://github.com/user-attachments/assets/5cfd3ad6-e25f-4355-993d-2f9e62352e2d) | ![Complete post](https://github.com/user-attachments/assets/1f1fc1e6-f96b-47c6-a0cd-f99742feebf6) |

| Access requests                                                                                     | Chat                                                                                     |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ![Receive section](https://github.com/user-attachments/assets/98e64534-31b8-4c1e-9ed5-2661936c5316) | ![Chat](https://github.com/user-attachments/assets/812ab5ce-504a-43af-96a8-36fbee2655b4) |

## Tech stack

- **Next.js 15** (App Router, React 19, server components)
- **TypeScript** in strict mode
- **MongoDB** with Mongoose
- **Clerk** for authentication
- **Tailwind CSS** with a token-based design system
- **Socket.IO** for realtime chat
- **Hugging Face Inference API** for sentence-similarity search

## Getting started

### Prerequisites

- Node.js 20 or newer
- A MongoDB database — local, or a free [Atlas](https://www.mongodb.com/atlas) cluster
- A [Clerk](https://dashboard.clerk.com) application (free tier is fine)
- Optional: a [Hugging Face](https://huggingface.co/settings/tokens) token for
  semantic search. Without it, search falls back to keyword matching.

### Setup

```bash
git clone https://github.com/V47VANSH/Cognify.git
cd Cognify
npm install
cp .env.example .env.local
```

Fill in `.env.local` — every variable is documented in
[`.env.example`](.env.example). Generate the socket signing secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Run it

```bash
npm run dev
```

This starts the Next.js app on <http://localhost:3000> and the Socket.IO server
on port 3001 together. Open the app, sign up, and you will be walked through
onboarding.

### Useful scripts

| Command             | What it does                               |
| ------------------- | ------------------------------------------ |
| `npm run dev`       | App + socket server, with hot reload       |
| `npm run build`     | Production build                           |
| `npm start`         | Run the production build and socket server |
| `npm run lint`      | ESLint                                     |
| `npm run typecheck` | TypeScript, no emit                        |
| `npm run format`    | Prettier, write                            |
| `npm run verify`    | Everything CI runs, in one command         |

## Project structure

```
src/
├── app/
│   ├── api/            REST route handlers (authenticated)
│   ├── feed/           Personalised feed + semantic search
│   ├── posts/          Own posts, and post detail
│   ├── requests/       Access requests, sent and received
│   ├── chats/          Conversation list and thread
│   ├── profile/        Public profiles
│   ├── onboarding/     First-run role + interests
│   └── page.tsx        Public landing page
├── components/
│   ├── ui/             Design-system primitives
│   ├── layout/         App shell and navigation
│   └── posts/          Post card, composer, access dialog
├── lib/
│   ├── models/         Mongoose schemas (TypeScript)
│   ├── api/            HTTP helpers, serializers, typed client
│   ├── auth.ts         Session → user resolution
│   ├── search.ts       Semantic search with fallback
│   └── db.ts           Pooled Mongo connection
└── server/             Standalone Socket.IO server
```

For how authentication, access control and realtime fit together, see
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Security

Access control is the core of this project, so it is documented explicitly in
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#access-control) and
[`SECURITY.md`](SECURITY.md). In short: every API route requires a session, the
acting user always comes from that session rather than from request input, and
restricted URLs are removed server-side before a response is serialised.

## Roadmap

- [ ] Replace the README screenshots with the rebuilt interface
- [ ] Automated tests for the access-control rules
- [ ] Pagination and infinite scroll on the feed
- [ ] Notifications for access decisions
- [ ] Dataset previews for tabular formats
- [ ] Organization accounts with multiple members

## Contributing

Contributions are welcome — see [`CONTRIBUTING.md`](CONTRIBUTING.md) for the
workflow and the checks that run on every pull request.

## License

[MIT](LICENSE)
