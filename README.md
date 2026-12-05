# Noxi

Noxi is an open-source, browser-based community platform for original block-building games. It pairs an early-2010s web aesthetic with modern account security, community features, and a virtual-coin catalog. It does not use proprietary game code, branded assets, or third-party game APIs.

## What is included

- Next.js 15, React 19, strict TypeScript, Tailwind CSS, reusable UI and API packages.
- PostgreSQL data model managed with Prisma, including accounts, profiles, games, assets, catalog, wallet, friends, messages, groups, forum, moderation, notifications, and badges.
- Credentials authentication with bcrypt password hashing, signed JWT sessions, same-origin checks, Zod validation, and endpoint rate limits.
- Game discovery, publishing, search, categories, visits, likes, favorites, comments, profiles, avatar settings, inventory, catalog publishing and purchases, daily rewards, friend requests, inbox, online status, follows, groups and roles, forum replies, reports, notifications, and a staff desk.
- Local, MinIO, or S3-compatible image storage, authenticated Socket.IO for local hosting and database-backed presence for serverless hosting, Docker Compose, Vitest, Playwright, ESLint, Prettier, and GitHub Actions.

## Quick start

Requirements: Node.js 20.11+, npm 10+, Docker Desktop (for the bundled PostgreSQL and MinIO services).

1. Copy `.env.example` to `.env`, `apps/web/.env.local`, and `packages/database/.env`. Set a private `NEXTAUTH_SECRET` (for example, `openssl rand -base64 32`). The app and Prisma CLI load env files from their workspace directories; the root copy configures Docker Compose.
2. Start the database and object store: `docker compose up -d db minio`.
3. Install and generate Prisma Client: `npm install` then `npm run db:generate`.
4. Create/update the local schema: `npm run db:push`. To create migration history during development, run `npm run db:migrate`.
5. Add the starter worlds, catalog items, badges, and forum categories: `npm run db:seed`.
6. Start the app: `npm run dev`.
7. Open [http://localhost:3000](http://localhost:3000). Create a member account from Join.

The reserved administrator handle is `@noxi`. Set `BOOTSTRAP_ADMIN_EMAIL` and a unique `BOOTSTRAP_ADMIN_PASSWORD` (at least 16 characters) in the host's secret settings before the first production start. The startup seed creates that account with the `ADMIN` role; it never writes the password into the repository. Handles including `admin`, `administrator`, `roblox`, `robloxadmin`, `support`, and `noxi` are reserved from public registration.

You can use `STORAGE_DRIVER=local` with `UPLOAD_DIR=./public/uploads` for local image files. The default Compose app configuration selects MinIO. Set `STORAGE_DRIVER=s3` and the `S3_*` variables for another S3-compatible provider. Uploads accept PNG, JPEG, WebP, and GIF images up to 5 MB.

## Deployment

For a no-cost personal deployment with `noxi.lol`, use Vercel Hobby with Supabase Free. Follow [DEPLOYMENT.md](DEPLOYMENT.md) for repository import, environment variables, persistent image storage, and GoDaddy DNS. The free plans have usage caps; do not add a payment method or upgrade. Email verification remains disabled until a mail provider is configured.

## Commands

| Command               | Purpose                                                                                |
| --------------------- | -------------------------------------------------------------------------------------- |
| `npm run dev`         | Start Next.js and the Socket.IO presence server                                        |
| `npm run build`       | Generate Prisma Client and build the web app                                           |
| `npm run start`       | Start the production Next.js and Socket.IO server                                      |
| `npm run lint`        | Run ESLint                                                                             |
| `npm test`            | Run Vitest                                                                             |
| `npm run test:e2e`    | Run Playwright browser tests (install Chromium with `npx playwright install chromium`) |
| `npm run db:generate` | Generate Prisma Client                                                                 |
| `npm run db:push`     | Apply the current schema to a development database                                     |
| `npm run db:migrate`  | Create/apply a Prisma development migration                                            |
| `npm run db:deploy`   | Apply committed migrations to a deployment database                                    |
| `npm run db:seed`     | Load starter content and create/promote the configured `@noxi` administrator           |

For production, set strong secrets, use TLS, restrict database and MinIO networks, and run a reviewed Prisma migration before deploying. The Docker Compose web container uses `prisma db push` for a convenient local stack; production releases should use migrations.

## Security and operations

Passwords are hashed with bcrypt (12 rounds); credential sessions use NextAuth's signed, HTTP-only cookie flow. Mutating JSON endpoints enforce same-origin requests, validate inputs, require a session, and apply basic per-process rate limiting. Prisma parameterizes database access. Configure a reverse proxy to pass the real client IP and apply shared/distributed rate limits when running multiple instances. Email verification is optional and intentionally disabled until an email delivery provider is configured.

Local and Docker hosting use an authenticated Socket.IO presence server. Serverless deployments use authenticated, rate-limited database heartbeat polling so online status works without a long-lived socket process. The game preview is a renderer integration point: the platform stores original game listings and community features but does not ship an engine or game runtime.

## Repository layout

```text
apps/web                 Next.js web app, API routes, auth, Socket.IO server
packages/ui              Reusable visual components
packages/database        Prisma schema, client, seed
packages/api             Shared API package boundary
packages/types           Shared TypeScript types
docker                   Container-related notes and assets
.github/workflows        CI pipeline
```

## License

MIT. See [LICENSE](LICENSE).
