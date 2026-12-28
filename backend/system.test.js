const test = require("node:test"),
  assert = require("node:assert/strict");
const crypto = require("crypto"),
  fs = require("fs/promises");
const nonce = crypto.randomUUID();
process.env.JWT_SECRET = crypto.randomUUID();
process.env.ADMIN_EMAIL = nonce + "@example.org";
process.env.ADMIN_PASSWORD = crypto.randomUUID();
process.env.AUDIO_DIR = require("os").tmpdir() + "/vccs-" + nonce;
const pool = require("./config/db"),
  { start, io } = require("./server"),
  { one, query } = require("./core"),
  { file, hash, inspect } = require("./evidence");
test("SHA-256 standard vector", () =>
  assert.equal(
    hash("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  ));
test(
  "MVP integration",
  { skip: !process.env.DB_NAME?.endsWith("_test") },
  async (t) => {
    await require("./init")();
    const server = await start(0);
    t.after(async () => {
      await io.close();
      await pool.end();
    });
    const url = "http://127.0.0.1:" + server.address().port;
    async function api(path, token, data, status = 200, extra = {}) {
      const raw = Buffer.isBuffer(data);
      const r = await fetch(url + "/api/" + path, {
        method: data ? "POST" : "GET",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": raw ? "audio/webm" : "application/json",
          ...extra,
        },
        body: raw ? data : data ? JSON.stringify(data) : undefined,
      });

      assert.equal(r.status, status, path);
      return r.headers.get("content-type").includes("audio")
        ? Buffer.from(await r.arrayBuffer())
        : r.json();
    }
    const password = process.env.ADMIN_PASSWORD;
    const accounts = [1, 2].map((i) => ({
      email: i + process.env.ADMIN_EMAIL,
      password,
      name: "Pilot " + i,
      role: "administrator",
    }));
    let admin, op, key;
    await t.test(
      "registration, role enforcement and authentication",
      async () => {
        for (const a of accounts)
          assert.equal(
            (await api("auth/register", null, a, 201)).role,
            "operator",
          );
        await api(
          "auth/login",
          null,
          { ...accounts[0], password: "invalidpassword" },
          401,
        );
        admin = (
          await api("auth/login", null, {
            email: process.env.ADMIN_EMAIL,
            password,
          })
        ).token;
        op = (await api("auth/login", null, accounts[0])).token;
        await api("events", op, null, 403);
        await api("users", "invalid", null, 401);
        assert.ok((await api("users", admin)).every((u) => !u.password_hash));
      },
    );
    await t.test(
      "two Chromium operators, signaling, WebRTC, PTT and playback",
      { timeout: 45000 },
      async () => {
        const browser = await require("playwright").chromium.launch({
          executablePath: process.env.CHROME,
          args: [
            "--use-fake-device-for-media-stream",
            "--use-fake-ui-for-media-stream",
            "--autoplay-policy=no-user-gesture-required",
          ],
        });
        try {
          const pages = [];
          for (const a of accounts) {
            const page = await browser.newPage();
            pages.push(page);
            page.on("pageerror", (err) => console.error(err.message));
            page.setDefaultTimeout(8500);
            await page.goto(url);
            await page.fill("[name=email]", a.email);
            await page.fill("[name=password]", password);
            await page.click('button:has-text("Sign in")');
            await page.waitForSelector('select option[value="1"]', {
              state: "attached",
            });
            await page.selectOption("select", "1");
            await page.click('button:has-text("Join channel")');
          }
          const [a, b] = pages;
          await a.bringToFront();
          await a.waitForTimeout(1000);
          await a.waitForSelector(".ptt:enabled");
          await a.locator(".ptt").hover();
          await a.mouse.down();
          await a.getByText("Recording • mic live").waitFor();
          await b.getByText(/PTT active/).waitFor();
          await a.waitForTimeout(2600);
          await a.mouse.up();
          await a.getByText("Audio verified").waitFor();
          const row = (await api("events", admin)).at(-1);
          key = row.event_id;
          assert.ok(row.details.micEnabled);
          assert.ok(row.details.receivedEnergy);
          assert.equal(row.event_status, "ended");
          assert.equal(
            hash(await api("events/" + key + "/audio", admin)),
            row.sha256,
          );
          await api("events/" + key + "/audio", op, null, 403);
        } finally {
          await browser.close();
        }
      },
    );
    await t.test(
      "case timeline, transcript search and tamper detection",
      async () => {
        assert.ok(key);
        await query(
          "insert into transcripts(recording_id,transcript_text) select recording_id,'Synthetic runway test.' from recordings where event_id=$1",
          key,
        );
        assert.ok((await api("events?q=runway", admin)).length);
        const c = await api("incidents", admin, {
          title: "Test",
          events: [key],
        });
        const report = await api(
          "incidents/" + c.incident_id + "/report",
          admin,
        );
        assert.match(report.aiGeneratedExtract, /runway/);
        await fs.appendFile(file(key), "changed");
        await api("events/" + key + "/audio", admin, null, 409);
        assert.equal(
          (await one("select * from recordings where event_id=$1", key))
            .recording_status,
          "corrupt",
        );
      },
    );
    await t.test(
      "abandoned, invalid and failed capture retain events",
      async () => {
        for (const state of ["missing", "incomplete", "failed"]) {
          const { event_id } = await one(
            `with e as (insert into communication_events(user_id,channel_id,event_type,event_status) select user_id,1,'ptt','failed' from users where email=$1 returning event_id)
insert into recordings(event_id,recording_status,created_at) select event_id,'pending',now()-interval '5 minutes' from e returning event_id`,
            accounts[0].email,
          );
          const path = "events/" + event_id;
          if (state === "missing") await inspect();
          if (state === "incomplete")
            await api(path + "/audio", op, Buffer.from("broken"), 422);
          if (state === "failed") await api(path + "/failure", op, {});
          const r = await one(
            "select * from recordings join communication_events using(event_id) where event_id=$1",
            event_id,
          );
          assert.equal(r.recording_status, state);
          assert.equal(r.file_verified, false);
        }
      },
    );
    await t.test("loss of saved file and absent recording row", async () => {
      await fs.rename(file(key), file(key) + ".unavailable");
      const e = await one(
        "insert into communication_events(user_id,channel_id,event_type,event_status) select user_id,1,'ptt','failed' from users where email=$1 returning event_id",
        accounts[0].email,
      );
      await inspect();
      for (const k of [key, e.event_id]) {
        const r = await one("select * from recordings where event_id=$1", k);
        assert.equal(r.recording_status, "missing");
        assert.equal(r.file_verified, false);
      }
    });
    await t.test("restricted channel rejects a nonmember", async () => {
      const c = await api("channels", admin, { channel_name: "Access test" });
      const response = await fetch(
        url + "/api/channels/" + c.channel_id + "/access",
        {
          method: "PUT",
          headers: {
            Authorization: "Bearer " + admin,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ restricted: true, members: [] }),
        },
      );
      assert.equal(response.status, 200);
      const socket = require("socket.io-client").io(url, {
        auth: { token: op },
      });
      try {
        assert.equal(
          await socket.timeout(4000).emitWithAck("join", c.channel_id),
          false,
        );
      } finally {
        socket.disconnect();
      }
    });
    await t.test("logout revokes JWT", async () => {
      await api("logout", op, {});
      await api("channels", op, null, 401);
    });
  },
);
test("extract excludes unverified sources", () => {
  const summary = require("./summary");
  assert.equal(
    summary([
      { event_id: 1, file_verified: false, transcript_text: "bad" },
      { event_id: 2, file_verified: true, transcript_text: "good" },
    ]),
    "#2 good",
  );
});
