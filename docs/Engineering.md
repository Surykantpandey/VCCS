# Engineering guide

## Architecture

This is a modular monolith. One Node process serves the React bundle, REST routes and Socket.IO rooms. There is no separate media server. A transcription request may start a short-lived local Python process. Keeping rooms in one process saves memory and rules out running multiple replicas.

```mermaid
flowchart LR
  A[Operator A] <-->|WebRTC audio| B[Operator B]
  A <-->|Socket.IO and HTTP| N[Express]
  B <-->|Socket.IO and HTTP| N
  R[Reviewer or admin] <-->|HTTP| N
  N --> P[(PostgreSQL)]
  N --> F[(Private WebM files)]
  N --> V[FFmpeg decode]
  N --> W[Optional Whisper]
```

## Entity relationships

```mermaid
erDiagram
  USERS ||--o{ COMMUNICATION_EVENTS : initiates
  CHANNELS ||--o{ COMMUNICATION_EVENTS : carries
  USERS ||--o{ CHANNEL_MEMBERS : assigned
  CHANNELS ||--o{ CHANNEL_MEMBERS : allows
  USERS o|--o{ AUDIT_LOGS : acts
  COMMUNICATION_EVENTS ||--o{ RECORDINGS : expects
  RECORDINGS ||--o{ TRANSCRIPTS : derives
  COMMUNICATION_EVENTS ||--o{ INCIDENT_EVENTS : linked
  INCIDENTS ||--o{ INCIDENT_EVENTS : groups
  HEALTH {
    bigint id PK
    timestamptz checked_at
    boolean writable
    integer errors
  }
  SETTINGS {
    boolean id PK
    boolean registration
  }
```

The original schema allows several recordings per event. The application creates one recording slot per PTT and one transcript per successful transcription. Health contains snapshots across all channels. Settings is a single row. See [original tables](../database/schema.sql) and [additive migration](../database/mvp.sql). The initializer executes both inside a transaction on an empty database. It resets the dump's search path before applying the migration.

## Follow a feature through the code

| Feature | Entry points and control flow |
|---|---|
| Start | backend/server.js loads configuration, applies Helmet and JSON limits, mounts routes and starts health checks. backend/build.js bundles frontend/main.jsx and its styles. |
| Identity | accounts.js validates email and password, hashes with bcrypt cost 12 and issues a four-hour HS256 JWT. core.js verifies the signature and reloads the active user and revision from PostgreSQL. Changing access or logging out increments the revision. |
| Roles | Operators can join channels. Supervisors review evidence. Investigators also manage channels and cases. Administrators have reviewer and investigator rights plus accounts, registration and audit. Use separate operator accounts for calls. |
| Radio | frontend/Console.jsx requests a microphone with the track initially disabled. radio.js admits up to two distinct operators. The existing peer offers, the new peer answers and both exchange ICE candidates. Media flows directly. |
| Talk | A press writes an event and pending recording in one SQL statement. The client waits for the event ID before enabling its track. Release, lost focus, link failure or timeout mutes it. The receiver samples inbound audio energy. An increase can be noise and does not prove intelligibility. |
| Capture | MediaRecorder collects the local sender's Opus track. evidence.js claims the pending slot, writes exclusively, reads back and compares SHA-256 digests. FFmpeg must decode audio and the duration must agree with the client within 250 ms or 6%, whichever is larger. |
| Recovery | Every 30 seconds inspect checks stored hashes, creates missing slots and expires abandoned captures after three minutes. Missing, failed, incomplete and corrupt are distinct. Playback and reports recheck saved bytes. The event survives a failed upload. |
| Review | Review in main.jsx polls the timeline, presence and health every 1.8 seconds. Completeness is verified slots divided by expected slots. A dash means no slots. This measures known events only. Health snapshots can lag the timeline. |
| Investigation | investigation.js applies parameterized filters and chronological pagination. A single SQL statement creates a case and links selected events. The report is a fresh snapshot, printable with the browser. Reopen it to refresh. |
| AI | transcribe.py runs faster-whisper tiny on CPU. summary.js uses TextRank to select up to five sentences from the first 300 verified transcript sentences. Quotes keep their event IDs and appear in time order. No transcript means no extract. |
| Audit | core.audit writes actor, action, target and time for account and channel changes, login, logout, joins, saves, playback, transcription and case actions. Audit writes are separate from most mutations. |

## Interview questions

**Why keep a separate event and recording?** A network interruption can lose the audio upload. Recording the intent before enabling the track gives reviewers a timestamp, channel and operator even then.

**Why use both Socket.IO and WebRTC?** Socket.IO routes control messages. WebRTC transports low-latency audio between peers. The backend only receives audio as a later file upload.

**Can a checksum prove a call happened?** No. It detects a difference from the bytes received by the server. It cannot authenticate the microphone, the speaker or what the listener heard.

**Why read PostgreSQL on authenticated requests?** It lets a disabled account or revoked token lose access without waiting four hours. The trade-off is an extra query.

**Why an extractive summary?** It needs little memory and keeps links to the source. A mistaken transcript or a sentence taken out of context can still mislead reviewers.

**How would you scale it?** First measure search and disk scan time. For larger deployments add indexed full-text search, durable verification jobs, private object storage and shared signaling state. Those changes are outside this simulator.
