# Installation

## Local development with Docker services

1. Install Node.js 20.11 or newer and Docker Desktop.
2. Copy `.env.example` to `.env`, `apps/web/.env.local`, and `packages/database/.env`. Choose a long random `NEXTAUTH_SECRET` in each copy. The app and Prisma commands load environment values from their respective workspace directories.
3. Start infrastructure: `docker compose up -d db minio`.
4. Run `npm install`, then `npm run db:generate` and `npm run db:push`.
5. Run `npm run dev`; visit `http://localhost:3000`.

To start the entire stack in containers, run `docker compose up --build`. PostgreSQL is on port 5432, the app is on port 3000, MinIO's S3 endpoint is port 9000, and its console is port 9001.

## Database migrations

Set `DATABASE_URL` to a PostgreSQL connection string. `npm run db:migrate` invokes `prisma migrate dev` and will create a development migration when the database is reachable. `npm run db:deploy` applies committed migrations with `prisma migrate deploy` for release environments. `npm run db:push` is a quick schema sync for disposable local environments.

## Storage

`STORAGE_DRIVER=local` writes validated image uploads under `UPLOAD_DIR` (default `apps/web/public/uploads` when run from the web workspace). `STORAGE_DRIVER=minio` stores them in the configured bucket and serves them through the app's asset route. The first upload creates the bucket if it does not exist. `STORAGE_DRIVER=s3` uses `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, and `S3_SECRET_KEY`; create the bucket in the provider before using the application.

## First administrator

Set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` as private environment secrets before the first production start. The idempotent startup seed creates the reserved `@noxi` account with the `ADMIN` role. Use a unique password with at least 16 characters. Never put it in source control. The admin route is restricted to `ADMIN` and `MODERATOR` accounts.

For a no-cost Vercel + Supabase setup, use the production checklist in [DEPLOYMENT.md](DEPLOYMENT.md). Set Vercel's project Root Directory to `apps/web`; its build command applies committed migrations and seeds starter content before building Next.js.
