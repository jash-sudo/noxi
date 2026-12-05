# Contributing

Thanks for helping build Noxi. Keep features original and avoid third-party proprietary code, branding, or assets.

1. Fork the repository and create a focused branch.
2. Install dependencies and start PostgreSQL using the instructions in `INSTALL.md`.
3. Make changes in the appropriate app or shared package. Keep request and database boundaries typed and validate untrusted input with Zod.
4. Run `npm run lint`, `npm test`, and `npm run build` before opening a pull request. For database changes, regenerate Prisma Client and explain migration impact.
5. Include a concise summary, setup notes, and screenshots for visible UI changes.

Report security vulnerabilities privately to the repository maintainers rather than opening a public issue with exploit details.
