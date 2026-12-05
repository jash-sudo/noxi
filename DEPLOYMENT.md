# Noxi deployment

The repository includes a Render Blueprint in `render.yaml`. It deploys the `noxi-platform` branch as one free Node web service and configures `noxi.lol` and `www.noxi.lol`. Keep a free-tier Supabase project for PostgreSQL and S3-compatible Storage. Do not add paid services or upgrade the Render or Supabase plans for this setup.

## Prepare Supabase

1. Use a free project in the `noxi` Supabase organization. A free project can pause after a week without activity; resume it before deploying if needed.
2. In Storage, create a private bucket named `noxi-assets`.
3. Create an S3 access key for that project and retain the access key ID and secret in the Render environment settings.
4. Copy the PostgreSQL connection string from the Supabase Connect panel. Use the session pooler connection when direct connections are unavailable from the deployment host. Include `sslmode=require` and URL-encode special characters in the password.

## Apply the Render Blueprint

1. Open the Render Blueprint sync linked to this repository and review it. It creates a single Free web service; the plan does not add a Render database, disk, or other paid resource.
2. Supply the manual values for `DATABASE_URL`, `BOOTSTRAP_ADMIN_PASSWORD`, `S3_ENDPOINT`, `S3_ACCESS_KEY`, and `S3_SECRET_KEY`. The other values, including `NEXTAUTH_SECRET`, are set by the Blueprint.
3. Use a unique administrator password with at least 16 characters. On first start the seed creates or promotes the reserved `@noxi` account using `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD`.
4. Wait for the service to become healthy at its `onrender.com` address. The start command applies Prisma migrations and seeds starter content.

Render Free services can sleep after 15 minutes without traffic and may take about a minute to start again. The free web instance has temporary local disk, so `STORAGE_DRIVER=s3` is required for uploads to survive restarts. Render pauses the free service rather than charging for outbound bandwidth over its included amount when no payment method is attached. Supabase Free provides limited database, egress, and storage quotas; monitor usage in its dashboard and do not upgrade the plan.

## Point GoDaddy DNS at Render

After the Render service is healthy and both custom domains show DNS instructions, replace only the existing website routing records in GoDaddy with the exact values Render displays. Keep unrelated Zoho verification and DMARC TXT records. Render automatically provisions TLS after DNS verification. Test both `https://noxi.lol` and `https://www.noxi.lol` before considering the cutover complete.

## Local development

For Docker-based development, follow the local database and MinIO instructions in [INSTALL.md](INSTALL.md). The production Blueprint does not use local upload storage or Docker Compose.
