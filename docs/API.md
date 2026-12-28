# HTTP and signaling reference

Use the same origin and prefix every path below with /api. Send JSON except for binary uploads. Send `Authorization: Bearer <token>` on all routes except registration and login. Database IDs are decimal strings. Timestamps use ISO UTC. The root GET / serves HTML to browsers and the original text health response to clients requesting text.

| Method and path | Permission | Body or result |
|---|---|---|
| POST /auth/register | Public when enabled | name, email, password. Returns 201 and operator identity. Client role is ignored. |
| POST /auth/login | Public | email, password. Returns token, user_id, name and role. |
| POST /logout | Signed in | Revokes all JWTs for the user and disconnects sockets. |
| GET /users | Admin | Account list without password hashes. |
| POST /users | Admin | name, email, password, role. |
| PATCH /users/:id | Admin | role and status (active or disabled). Cannot change own account. |
| GET, PATCH /settings | Admin | Read or set registration as a boolean. |
| GET /audit | Admin | Latest 200 actions. |
| GET /channels | Signed in | Channel list including status and restricted flag. |
| POST /channels | Investigator or admin | channel_name. |
| PATCH /channels/:id | Investigator or admin | status (active or closed). |
| GET /operators | Investigator or admin | Active operator IDs and names. |
| GET, PUT /channels/:id/access | Investigator or admin | GET returns assigned IDs. PUT replaces access with restricted boolean and members array of IDs. |
| GET /live | Reviewer | Connected participants by channel. |
| GET /health | Reviewer | Storage snapshot, errors, timestamps and current verification counts. |
| GET /events | Reviewer | Oldest first. Optional q, channel ID, operator name, status, from, to and zero-based page. 100 rows per page. |
| POST /events/:id/audio | Owning operator | Raw audio/webm up to 5 MiB with X-Duration-Ms. Requires a pending slot. Returns verified status after checks. |
| POST /events/:id/failure | Owning operator | Marks pending slot failed. |
| GET /events/:id/audio | Reviewer | Rechecked WebM bytes. |
| POST /events/:id/transcribe | Investigator or admin | Runs local transcription if absent. Read via GET /events. |
| GET /incidents | Investigator or admin | Case list. |
| POST /incidents | Investigator or admin | title, optional description, events array of 1–100 event IDs. Returns incident_id. |
| PATCH /incidents/:id | Investigator or admin | status (open or closed). |
| GET /incidents/:id/report | Investigator or admin | Incident, events, generated time, verified count and aiGeneratedExtract. |

Reviewer includes supervisor, investigator and administrator. Valid roles are lowercase. Passwords must have at least 10 characters and at most 72 UTF-8 bytes. Use a unique email. An example case request body follows.

```json
{"title":"Training call","description":"Review the gap","events":["42","43"]}
```

Errors have an error string. Expect 400 for input errors, 401 for invalid credentials or session, 403 for role denial, 404 for unavailable records, 409 for conflicts or failed integrity checks, 413 for size, 422 for rejected audio, 429 for login throttling and 503 for unavailable transcription. Unexpected failures return 500.

## Socket.IO

Connect on the default path with auth.token set to the JWT. Only operators may connect. Each socket can join one channel. Use an acknowledgement callback for join(channelId) and press(connected). Wait for peer(name, shouldOffer) before exchanging signal objects containing description or ice. The first peer makes the offer.

A successful press acknowledgement supplies an event ID. Emit mic(eventId) when enabling the sender track. The other browser sees speaking(eventId) and may emit heard(eventId) after an inbound energy increase. Emit release(failed) when muting. The peer receives quiet. On gone, close the peer connection and wait for another peer. Rejoin manually after a socket disconnect. Upload the completed recording over HTTP.
