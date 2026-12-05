# Free deployment

Noxi can run on the Vercel Hobby plan with Supabase Free for a small, personal community project. Both are $0 plans; do not add a payment method, start a trial, or upgrade. Free services have usage limits and can throttle or pause after those limits. Vercel Hobby custom domains are included. The app uses database-backed presence polling in production so it runs on Vercel's serverless Next.js runtime; the Socket.IO server remains available for the bundled Docker/local setup.

## 1. Prepare Supabase

Use the existing free Supabase project or create one within the free-project allowance. If it is paused, resume it. Wait until the dashboard says **Healthy** before continuing.

1. In **Storage**, create a private bucket called `noxi-assets`.
2. In **Storage → Configuration → S3**, enable the S3 protocol and create an access key pair. Copy the secret key when Supabase shows it; it is only displayed once. Note the endpoint and region shown on that page.
3. In **Connect → Direct** choose **Session pooler** and copy the URI. It needs the database password. If you reset that password, enter it in the connection URI and URL-encode special characters. Keep `sslmode=require`.

## 2. Import the GitHub project to Vercel

1. Sign in to Vercel with the GitHub account that can access `jash-sudo/noxi`, then import that repository.
2. Choose the `noxi-platform` branch and set **Root Directory** to `apps/web`. Keep the detected Next.js framework and the default build settings; `apps/web/vercel.json` runs production migrations and starter seeding before the Next.js build.
3. Add these Production environment variables in the Vercel project settings. Enter secrets directly into Vercel so they do not need to be pasted into chat or committed to Git.

| Key                        | Value                                                                              |
| -------------------------- | ---------------------------------------------------------------------------------- |
| `DATABASE_URL`             | Supabase session-pooler URI, including the database password and `sslmode=require` |
| `NEXTAUTH_URL`             | `https://noxi.lol`                                                                 |
| `NEXTAUTH_SECRET`          | A unique random secret, for example output from `openssl rand -base64 32`          |
| `NEXT_PUBLIC_SITE_URL`     | `https://noxi.lol`                                                                 |
| `BOOTSTRAP_ADMIN_EMAIL`    | An email address you control; this is the login email for reserved account `@noxi` |
| `BOOTSTRAP_ADMIN_USERNAME` | `noxi`                                                                             |
| `BOOTSTRAP_ADMIN_PASSWORD` | A unique password of at least 16 characters for `@noxi`                            |
| `STORAGE_DRIVER`           | `s3`                                                                               |
| `S3_ENDPOINT`              | Endpoint from Supabase Storage's S3 configuration                                  |
| `S3_REGION`                | Region from Supabase Storage's S3 configuration                                    |
| `S3_BUCKET`                | `noxi-assets`                                                                      |
| `S3_ACCESS_KEY`            | Supabase S3 access key ID                                                          |
| `S3_SECRET_KEY`            | Supabase S3 secret access key                                                      |
| `S3_FORCE_PATH_STYLE`      | `true`                                                                             |
| `S3_AUTO_CREATE_BUCKET`    | `false`                                                                            |

The first production build applies `prisma migrate deploy` and runs the idempotent starter seed. The seed creates or promotes the `@noxi` account using the configured login email and password. Redeploy after changing production environment variables.

## 3. Add the custom domain and update GoDaddy

Wait for the first Vercel deployment to succeed before changing DNS.

1. In Vercel **Project → Settings → Domains**, add `noxi.lol` and `www.noxi.lol`. Use the exact DNS record values Vercel displays.
2. In GoDaddy DNS, replace only the existing website routing records for `@` and `www` with those Vercel values. Leave unrelated records in place, including Zoho verification, email/MX, DMARC, and other TXT records.
3. Wait until Vercel reports both domains as verified and HTTPS is ready. Check `https://noxi.lol`, `https://www.noxi.lol`, registration, login, image upload, and the `@noxi` administrator account.

## Free plan limits

Vercel Hobby is intended for personal projects and has capped build, function, and bandwidth usage. Supabase Free has capped database and storage quotas and may pause inactive projects. Noxi does not require a paid Render service for this setup. Monitor usage and keep both providers on their free plans; if a quota is reached, the site may pause or reject requests until the quota resets.
