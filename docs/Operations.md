# Operations and validation

## Optional local AI

Core calls, verification, search, playback, cases and reports work without Python. Set AI=true in the Compose .env and rebuild web to include the transcription runtime. For native use install Python 3.11 or 3.12 in a virtual environment, run the following inside it and set PYTHON in backend/.env to the absolute path of its interpreter.

```sh
python -m pip install faster-whisper==1.2.1 av==16.0.1
```

Select Transcribe locally on a verified recording as investigator or administrator. The first use downloads the public tiny model from Hugging Face. Free anonymous downloads can be throttled. Audio stays local. Allow up to five minutes. The model uses two CPU threads and int8 weights. Only one transcription runs at a time. If unavailable or no speech is detected, the API returns 503 and the original remains available. Retry later. The default Docker model cache is lost on container recreation. Print the report again after transcription. Treat generated content as unverified assistance.

## Test procedure

Use an empty disposable PostgreSQL 17 database named vccs_test. Tests write accounts and evidence and change verification flags. Never point them at retained data. From backend, configure DB_HOST, DB_PORT, DB_USER and DB_PASSWORD in the shell. Test settings override credentials for the simulated users.

```sh
npm ci
npm run build
npx playwright install chromium
DB_NAME=vccs_test npm test
```

In PowerShell use `$env:DB_NAME="vccs_test"; npm test`. Install FFmpeg first. Optional CHROME selects an installed Chromium executable. Without an environment DB_NAME ending in _test, integration is skipped. CI creates its own PostgreSQL service. Tests use synthetic microphone input.

| Coverage | How to validate |
|---|---|
| AC-01–02 | Automated registration, invalid password, forged role ignored, forbidden evidence and revoked JWT. Manually disable an operator and check disconnect. |
| AC-03–08 | Automated two-browser join, PTT, mic and inbound energy observations, release, saved hash and authorized playback response. Confirm actual sound with two headsets and test denied permissions. |
| AC-09–13 | Automated invalid WebM, abandoned upload, explicit failure, changed bytes, absent slot and file loss. Also simulate read-only storage in a disposable installation. Check health after the next scan. |
| AC-14–18 | Automated seeded transcript search and case report. Manually call with spoken words, transcribe, search by time and channel, select two events, verify order and print. |
| AC-19–21 | Automated source filtering and summary fixture. Compare every quote to the primary recording. Check that disabling AI leaves playback available. |
| AC-22–24 | Follow the README on a fresh Windows machine. Test small screens, reconnect, app restart with volumes and repeat deployment. |

A development check of the timeline SQL against 10,000 added short synthetic transcripts took 26.3 ms in PostgreSQL for one page. This excludes HTTP and rendering. Measure both the two-second search and live-update targets on the intended hardware.

## Deployment

Use a single Linux container with persistent writable storage at /app/backend/audio and PostgreSQL 17 on a private network. Pass DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, PORT and JWT_SECRET through secret settings. Use a dedicated database owner and encrypted storage. Configure a TLS reverse proxy with WebSocket upgrades, at least 6 MiB request capacity and over five minutes for optional transcription. Microphones require HTTPS outside localhost. The included Compose binding is deliberately loopback only.

Local hosting avoids service charges. Before choosing a free host verify current compute, sleep, bandwidth, volume and database limits. Sleeping instances interrupt calls. Ephemeral filesystems lose evidence. Never enable automatic paid upgrades. No paid API is required. No hosted deployment is included.

## Security and limits

- Only run with trusted test users. Registration initially allows any visitor to become an operator. Disable it and restrict channels before sharing. Login and registration share 30 requests per minute per IP. A proxy can make several users share this allowance.
- HS256 tokens are held in memory. There are no refresh tokens. Rotate JWT_SECRET and restart to invalidate all tokens. Socket identity is checked on connection and every 30 seconds. Restrict environment access, database access and printed reports.
- Use Chrome or Edge with WebM/Opus. There is no TURN relay. Some NATs, VPNs and enterprise policies prevent direct WebRTC. Use a compatible local network. The server cannot inspect or enforce what a modified peer sends over an established direct connection.
- Recording covers the local sender only. Simultaneous PTT is possible. Mic and receiver observations come from clients. A malicious client could falsify them. Checksums detect file changes relative to the database, without providing an independent signature. Client duration and FFmpeg checks cannot detect every truncation or silence.
- The scanner rereads every hashed file. Keep the data set small. Disk write permission does not guarantee free capacity. Monitor available disk space and back up the database and audio together. Transcription and reports are separate from evidence. Failed uploads cannot overwrite a prior file.
- There is no automatic legal hold service, user password recovery, independent audit ledger, high availability or production compliance certification.

## Retention and deletion policy

Use one isolated project and named volumes per exercise. Retain all records together for the exercise and up to 30 days after closure. The exercise owner reviews open cases weekly and documents any extension before expiry. Do not delete individual files to save space. They will be reported as missing.

At expiry the owner checks that all cases are released and confirms the exact Compose project and backup inventory. Stop it, then explicitly remove only that exercise's database and audio volumes using Docker's volume manager. Remove corresponding exports, caches containing transcripts and backups under the same schedule. Record approval, date and volume names outside the deleted project. Native installations follow the same process for the dedicated database and AUDIO_DIR. Deletion is manual and permanent.
