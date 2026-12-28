const {
  query,
  one,
  id,
  label,
  identity,
  check,
  admin,
  investigate,
  review,
  audit,
  secret,
  z,
} = require("./core");
const bcrypt = require("bcryptjs"),
  jwt = require("jsonwebtoken");
const roles = z.enum([
  "operator",
  "supervisor",
  "administrator",
  "investigator",
]);
const credentials = z.object({
  email: z.string().trim().email().max(150).toLowerCase(),
  password: z
    .string()
    .min(10)
    .refine((s) => Buffer.byteLength(s) <= 72),
});
async function create(body, actor) {
  const { name, email, password, role } = credentials
    .extend({ name: label, role: roles.optional() })
    .parse(body);
  const user = await one(
    "insert into users(name,email,password_hash,role) values($1,$2,$3,$4) returning user_id,name,role",
    name,
    email,
    await bcrypt.hash(password, 12),
    actor ? role || "operator" : "operator",
  );
  await audit(actor || user, "created", "user", user.user_id, {
    role: user.role,
  });
  return user;
}
module.exports = (app, io) => {
  app.use(
    "/api/auth",
    require("express-rate-limit").rateLimit({ limit: 30, windowMs: 60000 }),
  );
  app.post("/api/auth/register", async (req, res) => {
    check((await one("select registration from settings")).registration, 403);
    res.status(201).json(await create(req.body));
  });
  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = credentials.parse(req.body);
    const u = await one(
      "select * from users where email=$1 and account_status='active'",
      email,
    );
    check(u && (await bcrypt.compare(password, u.password_hash)), 401);
    await audit(u, "login");
    res.json({
      token: jwt.sign({ sub: u.user_id, rev: u.revision }, secret, {
        expiresIn: "4h",
      }),
      name: u.name,
      role: u.role,
      user_id: u.user_id,
    });
  });
  app.use("/api", async (req, res, next) => {
    req.user = await identity(req.headers.authorization?.split("Bearer ")[1]);
    next();
  });
  app.post("/api/logout", async ({ user }, res) => {
    await query(
      "update users set revision=revision+1 where user_id=$1",
      user.user_id,
    );
    io.in("u" + user.user_id).disconnectSockets();
    await audit(user, "logout");
    res.json({});
  });
  app.get("/api/users", admin, async (req, res) =>
    res.json(
      await query(
        "select user_id,name,email,role,account_status from users order by name",
      ),
    ),
  );
  app.post("/api/users", admin, async (req, res) =>
    res.json(await create(req.body, req.user)),
  );
  app.patch("/api/users/:id", admin, async (req, res) => {
    const key = id.parse(req.params.id);
    check(key !== req.user.user_id);
    const { role, status } = z
      .object({ role: roles, status: z.enum(["active", "disabled"]) })
      .parse(req.body);
    check(
      await one(
        "update users set role=$1,account_status=$2,revision=revision+1 where user_id=$3 returning user_id",
        role,
        status,
        key,
      ),
      404,
    );
    io.in("u" + key).disconnectSockets();
    await audit(req.user, "access changed", "user", key, { role, status });
    res.json({});
  });
  app.get("/api/channels", async (req, res) =>
    res.json(await query("select * from channels order by channel_id")),
  );
  app.get("/api/settings", admin, async (req, res) =>
    res.json(await one("select registration from settings")),
  );
  app.patch("/api/settings", admin, async (req, res) => {
    const registration = z.boolean().parse(req.body.registration);
    await query("update settings set registration=$1", registration);
    await audit(req.user, "registration changed", "settings", null, {
      registration,
    });
    res.json({});
  });
  app.get("/api/live", review, (req, res) =>
    res.json(
      [...io.sockets.sockets.values()].flatMap((s) =>
        [...s.rooms]
          .filter((r) => /^c[0-9]+$/.test(r))
          .map((r) => ({
            channel: r.slice(1),
            name: s.data.user.name,
            id: s.data.user.user_id,
          })),
      ),
    ),
  );
  app.get("/api/operators", investigate, async (req, res) =>
    res.json(
      await query(
        "select user_id,name from users where role='operator' and account_status='active'",
      ),
    ),
  );
  app.get("/api/channels/:id/access", investigate, async (req, res) =>
    res.json(
      (
        await query(
          "select user_id from channel_members where channel_id=$1",
          id.parse(req.params.id),
        )
      ).map((u) => u.user_id),
    ),
  );
  app.put("/api/channels/:id/access", investigate, async (req, res) => {
    const key = id.parse(req.params.id);
    const { restricted, members } = z
      .object({ restricted: z.boolean(), members: z.array(id).max(500) })
      .parse(req.body);
    check(
      await one(
        `with c as (update channels set restricted=$2 where channel_id=$1 returning channel_id),
removed as (delete from channel_members where channel_id=$1 and not(user_id=any($3::bigint[]))),
added as (insert into channel_members(channel_id,user_id) select $1,unnest($3::bigint[]) on conflict do nothing)
select * from c`,
        key,
        restricted,
        members,
      ),
      404,
    );
    io.in("c" + key).disconnectSockets();
    await audit(req.user, "access changed", "channel", key, {
      restricted,
      members,
    });
    res.json({});
  });
  app.post("/api/channels", investigate, async (req, res) => {
    const row = await one(
      "insert into channels(channel_name) values($1) returning *",
      label.parse(req.body.channel_name),
    );
    await audit(req.user, "created", "channel", row.channel_id);
    res.json(row);
  });
  app.patch("/api/channels/:id", investigate, async (req, res) => {
    const key = id.parse(req.params.id),
      status = z.enum(["active", "closed"]).parse(req.body.status);
    check(
      await one(
        "update channels set status=$1 where channel_id=$2 returning channel_id",
        status,
        key,
      ),
      404,
    );
    io.in("c" + key).disconnectSockets();
    await audit(req.user, status, "channel", key);
    res.json({});
  });
  app.get("/api/audit", admin, async (req, res) =>
    res.json(
      await query("select * from audit_logs order by audit_id desc limit 200"),
    ),
  );
};
