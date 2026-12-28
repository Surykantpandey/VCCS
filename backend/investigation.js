const {
  one,
  query,
  review,
  investigate,
  id,
  label,
  z,
  check,
  audit,
} = require("./core");
const { verify, file } = require("./evidence");
const exec = require("util").promisify(require("child_process").execFile);
const timeline = `select e.*,u.name,c.channel_name,r.recording_status,r.file_verified,r.duration_seconds,r.sha256,r.verified_at,t.transcript_text
from communication_events e join users u using(user_id) join channels c using(channel_id)
left join recordings r using(event_id) left join transcripts t using(recording_id)`;
const order = " order by e.event_time,e.event_id";
let running = false;
module.exports = (app) => {
  app.get("/api/events", review, async (req, res) => {
    const date = z.iso.datetime().optional();
    const { from, to, q, channel, status, operator, page } = z
      .object({
        from: date,
        to: date,
        q: z.string().max(200).default(""),
        channel: id.optional(),
        status: label.optional(),
        operator: label.optional(),
        page: z.coerce.number().int().min(0).max(100000).default(0),
      })
      .parse(req.query);
    res.json(
      await query(
        timeline +
          ` where ($1::timestamptz is null or event_time>=$1) and ($2::timestamptz is null or event_time<=$2)
and ($3::bigint is null or e.channel_id=$3) and ($4::text is null or r.recording_status=$4)
and ($5::text is null or u.name ilike '%'||$5||'%') and concat_ws(' ',t.transcript_text,u.name,c.channel_name,e.event_id,e.event_status) ilike '%'||$6||'%'` +
          order +
          " limit 100 offset $7",
        from,
        to,
        channel,
        status,
        operator,
        q,
        page * 100,
      ),
    );
  });
  app.post("/api/events/:id/transcribe", investigate, async (req, res) => {
    check(!running, 409);
    running = true;
    try {
      const row = await one(
        "select * from recordings where event_id=$1 and sha256 is not null",
        id.parse(req.params.id),
      );
      check(row && (await verify(row)), 409);
      if (
        !(await one(
          "select 1 from transcripts where recording_id=$1",
          row.recording_id,
        ))
      ) {
        const { stdout } = await exec(
          process.env.PYTHON || "python",
          ["transcribe.py", file(row.event_id)],
          {
            timeout: 300000,
            env: { ...process.env, PYTHONIOENCODING: "utf-8" },
          },
        ).catch(() => ({ stdout: "" }));
        check(stdout.trim(), 503);
        await query(
          "insert into transcripts(recording_id,transcript_text) values($1,$2)",
          row.recording_id,
          stdout.trim(),
        );
        await audit(req.user, "transcribe", "recording", row.recording_id);
      }
      res.json({});
    } finally {
      running = false;
    }
  });
  app.get("/api/incidents", investigate, async (req, res) =>
    res.json(await query("select * from incidents order by incident_id desc")),
  );
  app.post("/api/incidents", investigate, async (req, res) => {
    const { title, description, events } = z
      .object({
        title: label,
        description: z.string().max(3000).default(""),
        events: z.array(id).min(1).max(100),
      })
      .parse(req.body);
    const row = await one(
      `with i as (insert into incidents(title,description) values($1,$2) returning incident_id)
insert into incident_events select incident_id,unnest($3::bigint[]),now() from i returning incident_id`,
      title,
      description,
      events,
    );
    await audit(req.user, "opened", "incident", row.incident_id);
    res.json(row);
  });
  app.patch("/api/incidents/:id", investigate, async (req, res) => {
    const key = id.parse(req.params.id),
      status = z.enum(["closed", "open"]).parse(req.body.status);
    check(
      await one(
        "update incidents set status=$1,updated_at=now() where incident_id=$2 returning incident_id",
        key,
        status,
      ),
      404,
    );
    await audit(req.user, status, "incident", key);
    res.json({});
  });
  app.get("/api/incidents/:id/report", investigate, async (req, res) => {
    const key = id.parse(req.params.id);
    const incident = await one(
      "select * from incidents where incident_id=$1",
      key,
    );
    check(incident, 404);
    for (const row of await query(
      "select r.* from recordings r join incident_events using(event_id) where incident_id=$1 and sha256 is not null",
      key,
    ))
      await verify(row);
    const events = await query(
      timeline +
        " join incident_events using(event_id) where incident_id=$1" +
        order,
      key,
    );
    const summary = require("./summary")(events);
    await audit(req.user, "report", "incident", key);
    res.json({
      incident,
      events,
      generated: new Date(),
      verified: events.filter((e) => e.file_verified).length,
      aiGeneratedExtract: summary,
    });
  });
};
