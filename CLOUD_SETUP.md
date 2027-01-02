# Bookly Cloud Setup

This patch adds a PostgreSQL backend and Vercel configuration without replacing the existing SQLite backend or frontend. Copy the contents into the repository root on the cloud-deployment branch. Do not copy any real data or credentials.

Prerequisites: Node.js, pg dependency, the Bookly PostgreSQL schema and dedicated bookly_app role/policies. Configure DATABASE_URL privately (never commit it). TLS certificate verification is enabled; when required, supply the Supabase CA as PG_CA_CERT. Use the project's connection pooler with the dedicated role username.

Run `node --test cloud/tests/sql.test.mjs` for SQL conversion tests. Once credentials are configured, run `node --env-file=.env.local cloud/check.mjs` to verify the connection, permissions and transactional reads/writes. This test rolls back its rows.

The cloud version uses the Vercel request/response limits: attachments are capped at 3 MiB, backup/restore is limited to small accounts. Larger files and offline data remain supported by the original local version. The cloud version still needs live PostgreSQL integration and Vercel preview testing before public release.

The existing SQLite test suite is unchanged. During conversion, 94 regression tests passed when executing the async handler against an isolated SQLite adapter (some tests cover unchanged helper functions). This is not a live PostgreSQL test.
