# VCCS · Voice Communication Control System

A browser simulator for two-person radio calls and evidence review. Use fictional data and consenting participants only. This learning project is **not certified for aviation**. It cannot control real equipment.

## Start on Windows, macOS or Linux

Install Git and Docker with the Compose v2 plugin. On Windows use Linux containers with WSL2. On an 8 GB machine start without AI and close other memory-heavy apps.

1. Clone the branch and enter its root.

   ```sh
   git clone -b feature/vccs-console https://github.com/Surykantpandey/VCCS.git
   cd VCCS
   cp .env.example .env
   ```

2. Edit the ignored .env file. Set DB_PASSWORD, JWT_SECRET and ADMIN_PASSWORD to **three different** random values. Generate each separately with a password manager or the command below. Set ADMIN_EMAIL to your admin address. Use 12–72 bytes for the admin password.

   ```sh
   docker run --rm node:24-bookworm-slim node -p "require('crypto').randomBytes(32).toString('hex')"
   ```

3. Start the app and open http://localhost:5000 in current desktop Chrome or Edge.

   ```sh
   docker compose up --build -d
   docker compose logs web
   ```

The first start creates the schema, Tower 01 and the configured administrator. An existing address keeps its password and role. Remove the admin variables after the first successful login and recreate web. Keep the database password and signing key. Stop with `docker compose down`. Volumes survive this command.

## Try a call

- Sign in as administrator. Create a supervisor and investigator in Administration. Use separate browser windows to register two operators. Disable public registration after onboarding.
- Each operator joins Tower 01 and grants microphone access. Use headphones. Wait for Connected. Hold **Hold to talk**, speak for several seconds and release. Check for an audio verification message.
- The supervisor sees channel presence, health and chronological events. The investigator can play originals, transcribe if enabled, search and select events, create a case, then print its report in Incidents. Channels controls admission. Saving channel access disconnects existing participants.
- JWTs live in page memory. Refresh signs the UI out. Sign out explicitly to revoke all sessions for that user.

## Native development

Install Node 24, PostgreSQL 17 and FFmpeg on PATH. Create a database called vccs. Copy the example to backend/.env for native use. Set the same credentials as above and specify DB_HOST, DB_PORT (default 5433), DB_NAME and DB_USER (default postgres). Use a role that owns the database. Run from backend.

```sh
npm ci
npm run initdb
npm run build
npm start
```

Rebuild after frontend edits. The same Express process serves the UI, API and Socket.IO. The optional AI setup and test commands are in [Operations](docs/Operations.md).

## Documentation

- [Requirements](docs/SRS.md)
- [Architecture, ER diagram, implementation and interview guide](docs/Engineering.md)
- [HTTP and Socket.IO API](docs/API.md)
- [Deployment, tests, security, retention and limitations](docs/Operations.md)
