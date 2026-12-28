const crypto = require("crypto"),
  fs = require("fs/promises"),
  path = require("path");
const exec = require("util").promisify(require("child_process").execFile);
const { one, query, role, review, id, check, audit } = require("./core");
const root = path.resolve(process.env.AUDIO_DIR || "audio");
const file = (key) => path.join(root, key + ".webm");
const hash = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");
async function verify(row) {
  let bytes,
    state = "missing";
  try {
    bytes = await fs.readFile(file(row.event_id));
    state = hash(bytes) === row.sha256 ? "verified" : "corrupt";
  } catch (e) {
    if (e.code !== "ENOENT") state = "failed";
  }
  const ok = state === "verified";
  await query(
    "update recordings set file_verified=$2,recording_status=$3,verified_at=case when $2 then now() else verified_at end where recording_id=$1",
    row.recording_id,
    ok,
    state,
  );
  return ok ? bytes : null;
}
async function inspect() {
  let writable = true;
  try {
    await fs.mkdir(root, { recursive: true });
    await fs.access(root, 2);
  } catch {
    writable = false;
  }
  await query(
    `update recordings set recording_status='missing' where recording_status in ('pending','saving') and created_at<now()-interval '3 minutes'`,
  );
  await query(
    "update communication_events set event_status='failed' where event_type='ptt' and event_status='requested' and event_time<now()-interval '3 minutes'",
  );
  await query(
    "insert into recordings(event_id,recording_status) select event_id,'missing' from communication_events e where event_type='ptt' and not exists(select 1 from recordings r where r.event_id=e.event_id)",
  );
  await query(
    "update recordings set file_verified=false,recording_status='incomplete' where sha256 is null and (file_verified or recording_status='verified')",
  );
  for (const row of await query(
    "select * from recordings where sha256 is not null",
  ))
    await verify(row);
  await query(
    `insert into health(writable,errors,last_saved,last_verified) select $1,count(*) filter(where recording_status not in ('verified','pending','saving')),max(saved_at),max(verified_at) from recordings`,
    writable,
  );
}
const pending =
  " where event_id=$1 and recording_status='pending' and event_id in (select event_id from communication_events where user_id=$2)";
function routes(app) {
  app.get("/api/health", review, async (req, res) =>
    res.json(
      (await one(
        `select *, (select count(*) from recordings) expected,(select count(*) from recordings where file_verified) verified from health order by id desc limit 1`,
      )) || {},
    ),
  );
  app.post("/api/events/:id/failure", role("operator"), async (req, res) => {
    check(
      await one(
        "update recordings set recording_status='failed'" +
          pending +
          " returning event_id",
        id.parse(req.params.id),
        req.user.user_id,
      ),
      409,
    );
    res.json({});
  });
  app.post(
    "/api/events/:id/audio",
    role("operator"),
    require("express").raw({ type: "audio/webm", limit: "5mb" }),
    async (req, res) => {
      const key = id.parse(req.params.id);
      const row = await one(
        "update recordings set recording_status='saving'" +
          pending +
          " returning *",
        key,
        req.user.user_id,
      );
      check(row, 409);
      let state = "failed";
      try {
        const bytes = req.body;
        check(Buffer.isBuffer(bytes) && bytes.length > 0, 422);
        await fs.writeFile(file(key), bytes, { flag: "wx", mode: 0o600 });
        const saved = await fs.readFile(file(key));
        check(hash(saved) === hash(bytes), 422);
        state = "incomplete";
        const { stdout } = await exec(
          "ffmpeg",
          [
            "-v",
            "error",
            "-xerror",
            "-protocol_whitelist",
            "file",
            "-f",
            "matroska",
            "-i",
            file(key),
            "-t",
            "65",
            "-map",
            "0:a:0",
            "-ar",
            "8000",
            "-ac",
            "1",
            "-f",
            "s16le",
            "-",
          ],
          { encoding: "buffer", maxBuffer: 1200000, timeout: 12000 },
        );
        const duration = stdout.length / 16000,
          expected = Number(req.headers["x-duration-ms"]) / 1000;
        check(
          expected > 0 &&
            expected <= 62 &&
            duration > 0 &&
            Math.abs(duration - expected) <= Math.max(0.25, expected * 0.06),
          422,
        );
        state = "failed";
        check(
          await one(
            `update recordings set recording_status='verified',file_path=$2,sha256=$3,duration_seconds=$4,file_verified=true,verified_at=now(),saved_at=now() where recording_id=$1 and recording_status='saving' returning event_id`,
            row.recording_id,
            key + ".webm",
            hash(saved),
            duration,
          ),
          409,
        );
      } catch (e) {
        await query(
          "update recordings set recording_status=$2 where recording_id=$1 and not file_verified",
          row.recording_id,
          state,
        );
        check(false, 422);
      }
      await audit(req.user, "saved", "recording", row.recording_id);
      res.json({ status: "verified" });
    },
  );
  app.get("/api/events/:id/audio", review, async (req, res) => {
    const row = await one(
      "select * from recordings where event_id=$1 and sha256 is not null",
      id.parse(req.params.id),
    );
    check(row, 404);
    const bytes = await verify(row);
    check(bytes, 409);
    await audit(req.user, "play", "recording", row.recording_id);
    res.type("audio/webm").send(bytes);
  });
}
module.exports = { inspect, routes, verify, file, hash };
