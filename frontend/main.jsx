import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  AudioLines,
  Radio,
  Activity,
  Users,
  LogOut,
  FileSearch,
  ShieldCheck,
  FolderOpen,
  Play,
} from "lucide-react";
import Console from "./Console";
import "./style.css";
const roles = ["operator", "investigator", "supervisor", "administrator"];
const stamp = (s) => (s ? new Date(s).toLocaleString() : "—");
const fields = (e) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.target));
};
const options = (list) => list.map((x) => <option key={x}>{x}</option>);
function Account({ submit, admin = false }) {
  const [register, toggle] = state(admin);
  return (
    <form onSubmit={(e) => submit(fields(e), register)}>
      <h2>
        {admin
          ? "New account"
          : register
            ? "Create operator account"
            : "Sign in"}
      </h2>
      {register && <input required name="name" placeholder="Full name" />}
      <input type="email" required name="email" placeholder="Email address" />
      <input
        required
        type="password"
        minLength={10}
        name="password"
        placeholder="Password · 10+ characters"
      />
      {admin && <select name="role">{options(roles)}</select>}
      <button>{register ? "Create account" : "Sign in"}</button>
      {!admin && (
        <button
          type="button"
          className="ghost"
          onClick={() => toggle(!register)}
        >
          {register ? "Back to sign in" : "Register as operator"}
        </button>
      )}
    </form>
  );
}
function Admin({ api, channels, run }) {
  const [enabled, enable] = state(false);
  const [users, list] = state([]),
    [logs, log] = state([]);
  const load = async () => {
    enable((await api("/settings")).registration);
    list(await api("/users"));
    log(await api("/audit"));
  };
  useEffect(() => {
    run(load);
  }, []);
  function save(path, method, body) {
    run(async () => {
      await api(path, method, body);
      await load();
    });
  }
  return (
    <>
      <div className="split">
        <article>
          <h2>Team access</h2>
          {users.map((u) => (
            <form
              className="row"
              key={u.user_id}
              onSubmit={(e) => save("/users/" + u.user_id, "PATCH", fields(e))}
            >
              <strong>
                {u.name} · {u.email}
              </strong>
              <select name="role" defaultValue={u.role}>
                {options(roles)}
              </select>
              <select name="status" defaultValue={u.account_status}>
                {options(["active", "disabled"])}
              </select>
              <button>Save</button>
            </form>
          ))}
        </article>
        <article>
          <Account admin submit={(b) => save("/users", "POST", b)} />
          <hr />
          <button
            onClick={() =>
              save("/settings", "PATCH", { registration: !enabled })
            }
          >
            {enabled ? "Disable" : "Enable"} public registration
          </button>
        </article>
      </div>
      <article>
        <h2>Audit trail · latest 200</h2>
        {logs.map((l) => (
          <p key={l.audit_id}>
            {stamp(l.created_at)} · User {l.user_id} · {l.action} ·{" "}
            {l.entity_type} #{l.entity_id}
          </p>
        ))}
      </article>
    </>
  );
}
function Access({ api, channels, run }) {
  const [operators, list] = state([]),
    [key, choose] = state(""),
    [members, set] = state([]);
  useEffect(() => {
    run(async () => list(await api("/operators")));
  }, []);
  function save(path, method, data) {
    run(async () => {
      await api(path, method, data);
      choose("");
    });
  }
  return (
    <article>
      <hr />
      <h2>Channels</h2>
      <form
        className="row"
        onSubmit={(e) => save("/channels", "POST", fields(e))}
      >
        <input required name="channel_name" placeholder="Channel name" />
        <button>Add</button>
      </form>
      {channels.map((c) => (
        <p key={c.channel_id}>
          {c.channel_name}{" "}
          <button
            className="ghost"
            onClick={() =>
              save("/channels/" + c.channel_id, "PATCH", {
                status: c.status === "active" ? "closed" : "active",
              })
            }
          >
            {c.status === "active" ? "Close" : "Reopen"}
          </button>
        </p>
      ))}
      <h2>Access list</h2>
      <select
        value={key}
        onChange={(e) => {
          const id = e.target.value;
          choose("");
          if (id)
            run(async () => {
              set(await api("/channels/" + id + "/access"));
              choose(id);
            });
        }}
      >
        <option value="">Select channel</option>
        {channels.map((c) => (
          <option value={c.channel_id} key={c.channel_id}>
            {c.channel_name} · {c.restricted ? "Restricted" : "Public"}
          </option>
        ))}
      </select>
      {key && (
        <form
          key={key}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.target);
            save("/channels/" + key + "/access", "PUT", {
              restricted: f.has("restricted"),
              members: f.getAll("members"),
            });
          }}
        >
          <label>
            <input
              type="checkbox"
              name="restricted"
              defaultChecked={
                channels.find((c) => c.channel_id === key)?.restricted
              }
            />{" "}
            Restrict to selected operators
          </label>
          {operators.map((u) => (
            <label key={u.user_id}>
              <input
                type="checkbox"
                name="members"
                value={u.user_id}
                defaultChecked={members.includes(u.user_id)}
              />{" "}
              {u.name} #{u.user_id}
            </label>
          ))}
          <button>Save and disconnect channel</button>
        </form>
      )}
    </article>
  );
}
function Review({ api, run, channels, tab, session }) {
  const [live, roster] = state([]);
  const [health, h] = state({}),
    [events, list] = state([]),
    [filters, filter] = state({}),
    [page, go] = state(0),
    [selected, pick] = state([]),
    [cases, update] = state([]),
    [report, show] = state(),
    [player, play] = state({});
  const investigator = session.role !== "supervisor";
  const load = async () => {
    list(await api("/events?" + new URLSearchParams({ ...filters, page })));
    h(await api("/health"));
    roster(await api("/live"));
    if (investigator) update(await api("/incidents"));
  };
  useEffect(() => {
    run(load);
    const t = setInterval(() => run(load), 1800);
    return () => clearInterval(t);
  }, [page, filters]);
  useEffect(
    () => () => {
      if (player.url) URL.revokeObjectURL(player.url);
    },
    [player],
  );
  const open = (key) =>
    run(async () => show(await api("/incidents/" + key + "/report")));
  const timeline = (rows) =>
    rows.map((e) => {
      const key = e.event_id;
      return (
        <section key={key}>
          <div className="row">
            {investigator && !report && (
              <input
                aria-label={"Select " + key}
                type="checkbox"
                checked={selected.includes(key)}
                onChange={() =>
                  pick(
                    selected.includes(key)
                      ? selected.filter((k) => k !== key)
                      : [...selected, key],
                  )
                }
              />
            )}
            <strong>
              #{key} · {e.name}
            </strong>
            {e.channel_name}
            <span>{stamp(e.event_time)}</span>
            <b className={e.file_verified ? "ok" : "warn"}>
              {e.recording_status || "missing"}
            </b>
          </div>
          <p>
            PTT {e.event_status} ·{" "}
            {e.details?.micEnabled ? "Mic enabled" : "Mic unconfirmed"} · Peer #
            {e.details?.peer || "—"} ·{" "}
            {e.details?.connected ? "Connected" : "No link"} ·{" "}
            {e.details?.receivedEnergy
              ? "Receiver observed audio"
              : "Delivery unconfirmed"}
          </p>
          {e.file_verified && (
            <div className="row">
              <button
                onClick={() =>
                  run(async () =>
                    play({
                      key,
                      url: URL.createObjectURL(
                        await api("/events/" + key + "/audio"),
                      ),
                    }),
                  )
                }
              >
                <Play size={14} /> Original · {e.duration_seconds}s
              </button>
              {player.key === key && (
                <audio controls autoPlay src={player.url} />
              )}
              {investigator && !e.transcript_text && (
                <button
                  className="ghost"
                  onClick={() =>
                    run(async () => {
                      await api("/events/" + key + "/transcribe", "POST");
                      await load();
                      if (report) open(report.incident.incident_id);
                    })
                  }
                >
                  Transcribe locally
                </button>
              )}
              <details>
                <summary>SHA-256</summary>
                {e.sha256}
              </details>
            </div>
          )}
          {e.transcript_text && (
            <p>AI transcript · verify against audio — {e.transcript_text}</p>
          )}
        </section>
      );
    });
  if (tab === "Incidents")
    return (
      <>
        <article>
          <h2>Case files</h2>
          {cases.length === 0 && (
            <p>Select events in Investigation to open a case.</p>
          )}
          {cases.map((c) => (
            <button
              className="ghost"
              key={c.incident_id}
              onClick={() => open(c.incident_id)}
            >
              #{c.incident_id} {c.title} · {c.status}
            </button>
          ))}
        </article>
        {report && (
          <article>
            <small>INVESTIGATION REPORT · {stamp(report.generated)}</small>
            <h2>{report.incident.title}</h2>
            <p>{report.incident.description}</p>
            <p>
              {report.verified}/{report.events.length} recordings verified ·{" "}
              {report.incident.status}
            </p>
            <button onClick={() => window.print()}>Print / PDF</button>{" "}
            <button
              className="ghost"
              onClick={() =>
                run(async () => {
                  const c = report.incident;
                  await api("/incidents/" + c.incident_id, "PATCH", {
                    status: c.status === "closed" ? "open" : "closed",
                  });
                  open(c.incident_id);
                })
              }
            >
              Change case status
            </button>
            <h3>AI-generated summary · transcript extracts</h3>
            <p>
              {report.aiGeneratedExtract ||
                "No verified transcripts available."}
            </p>
            <p>
              Check every statement against original audio. No safety decisions.
            </p>
            {timeline(report.events)}
          </article>
        )}
      </>
    );
  return (
    <>
      <div className="metrics">
        {[
          ["Expected", health.expected],
          ["Verified", health.verified],
          ["Review required", health.errors],
          [
            "Completeness",
            +health.expected
              ? Math.floor((100 * health.verified) / health.expected) + "%"
              : "—",
          ],
        ].map(([k, v]) => (
          <article key={k}>
            <small>{k}</small>
            <h2 className={k === "Review required" && +v ? "warn" : ""}>
              {v ?? "—"}
            </h2>
          </article>
        ))}
      </div>
      <p>
        <ShieldCheck size={16} /> Storage{" "}
        {health.writable ? "writable" : "unavailable"} · Checked{" "}
        {stamp(health.checked_at)} · Last saved {stamp(health.last_saved)} ·
        Last verified {stamp(health.last_verified)}
      </p>
      <article>
        <h2>Channel activity</h2>
        {channels.map((c) => (
          <p key={c.channel_id}>
            {c.channel_name} · {c.status} ·{" "}
            {live
              .filter((u) => u.channel === c.channel_id)
              .map((u) => u.name)
              .join(", ") || "No operators"}
          </p>
        ))}
      </article>
      <article>
        <h2>Communication timeline</h2>
        <form
          className="row"
          onSubmit={(e) => {
            const data = fields(e);
            for (const k in data)
              if (!data[k]) delete data[k];
              else if (["from", "to"].includes(k))
                data[k] = new Date(data[k]).toISOString();
            filter(data);
            go(0);
          }}
        >
          <input name="q" placeholder="Search transcripts or events" />
          <input name="operator" placeholder="Operator" />
          <select name="channel">
            <option value="">All channels</option>
            {channels.map((c) => (
              <option key={c.channel_id} value={c.channel_id}>
                {c.channel_name}
              </option>
            ))}
          </select>
          <select name="status">
            <option value="">All states</option>
            {options([
              "verified",
              "failed",
              "missing",
              "incomplete",
              "corrupt",
              "pending",
              "saving",
            ])}
          </select>
          <label>
            From <input name="from" type="datetime-local" />
          </label>
          <label>
            To <input name="to" type="datetime-local" />
          </label>
          <button>Search</button>
        </form>
        {investigator && selected.length > 0 && (
          <form
            className="row"
            onSubmit={(e) => {
              const data = fields(e);
              run(async () => {
                await api("/incidents", "POST", { ...data, events: selected });
                pick([]);
                alert("Saved in Incidents");
              });
            }}
          >
            <input required name="title" placeholder="Incident title" />
            <input name="description" placeholder="Notes" />
            <button>Link {selected.length} to new case</button>
          </form>
        )}
        {timeline(events)}
        {!events.length && <p>No matching communications.</p>}
        <button disabled={!page} onClick={() => go(page - 1)}>
          Previous
        </button>{" "}
        {page + 1}{" "}
        <button disabled={events.length < 100} onClick={() => go(page + 1)}>
          Next
        </button>
      </article>
    </>
  );
}
function App() {
  const [session, login] = state(),
    [tab, select] = state(""),
    [error, notify] = state(""),
    [channels, set] = state([]);
  const run = (fn) =>
    Promise.resolve()
      .then(fn)
      .catch((e) => notify(e.message));
  async function api(path, method = "GET", data, headers = {}) {
    const raw = data instanceof Blob;
    const res = await fetch("/api" + path, {
      method,
      headers: {
        Authorization: "Bearer " + (session?.token || ""),
        "Content-Type": raw ? "audio/webm" : "application/json",
        ...headers,
      },
      body: raw ? data : JSON.stringify(data),
    });
    if (!res.ok) {
      if (res.status === 401) login(null);
      throw Error((await res.json()).error);
    }
    return res.headers.get("content-type").includes("audio")
      ? res.blob()
      : res.json();
  }
  useEffect(() => {
    if (!session) return;
    const load = () => run(async () => set(await api("/channels")));
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [session]);
  const brand = (
    <header>
      <AudioLines /> VCCS <small>SIMULATION</small>
    </header>
  );
  const message = error && (
    <button className="message" onClick={() => notify("")}>
      {String(error)} ×
    </button>
  );
  if (!session)
    return (
      <main className="login">
        {brand}
        <article>
          <small>VOICE COMMUNICATION CONTROL SYSTEM</small>
          <Account
            submit={(data, register) =>
              run(async () => {
                if (register) await api("/auth/register", "POST", data);
                const user = await api("/auth/login", "POST", data);
                login(user);
                notify("");
                select(
                  user.role === "operator"
                    ? "Operator console"
                    : user.role === "supervisor"
                      ? "Supervisor"
                      : "Investigation",
                );
              })
            }
          />
        </article>
        {message}
      </main>
    );
  const admin = session.role === "administrator";
  return (
    <>
      <nav>
        {brand}
        <span>
          {session.name} / {session.role}
        </span>
        <button
          className="ghost"
          onClick={() =>
            run(async () => {
              try {
                await api("/logout", "POST");
              } finally {
                login(null);
              }
            })
          }
        >
          <LogOut size={16} /> Sign out
        </button>
      </nav>
      <main>
        <div className="row">
          {[
            ["Operator console", Radio, session.role === "operator"],
            ["Supervisor", Activity, admin || session.role === "supervisor"],
            [
              "Investigation",
              FileSearch,
              admin || session.role === "investigator",
            ],
            ["Channels", Radio, admin || session.role === "investigator"],
            ["Incidents", FolderOpen, admin || session.role === "investigator"],
            ["Administration", Users, admin],
          ].map(
            ([title, Icon, visible]) =>
              visible && (
                <button
                  key={title}
                  className={title === tab ? "" : "ghost"}
                  onClick={() => select(title)}
                >
                  <Icon size={16} /> {title}
                </button>
              ),
          )}
        </div>
        <h1>{tab}</h1>
        {React.createElement(
          tab === "Channels"
            ? Access
            : tab === "Administration"
              ? Admin
              : tab === "Operator console"
                ? Console
                : Review,
          { key: tab, api, channels, run, session, tab, notify },
        )}
        {message}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
