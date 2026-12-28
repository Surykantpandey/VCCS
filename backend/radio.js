const { identity, check, id, one, query, audit, z } = require("./core");
module.exports = (io) => {
  io.use(async (s, next) => {
    try {
      s.data.user = await identity(s.handshake.auth.token);
      check(s.data.user.role === "operator");
      next();
    } catch {
      next(Error("Access denied"));
    }
  });
  io.on("connection", (s) => {
    const u = s.data.user;
    let allowance = 100;
    s.use((packet, next) => {
      if (--allowance < 0) return s.disconnect(true);
      next();
    });
    const refill = setInterval(() => (allowance = 100), 10000);
    s.once("disconnect", () => clearInterval(refill));
    s.join("u" + u.user_id);
    let timeout,
      room,
      active,
      busy = false;
    const peer = () =>
      [...io.sockets.sockets.values()].find(
        (x) => x !== s && room && x.rooms.has(room),
      );
    const end = async (failed) => {
      clearTimeout(timeout);
      const key = active;
      active = null;
      if (!key) return;
      s.to(room).emit("quiet");
      await query(
        "update communication_events set event_status=$2,details=details||jsonb_build_object('ended',now()) where event_id=$1",
        key,
        failed ? "failed" : "ended",
      );
    };
    s.data.end = end;
    s.on("disconnect", () => {
      if (room) {
        s.to(room).emit("gone");
        peer()?.data.end(true).catch(console.error);
      }
      end(true).catch(console.error);
    });
    const timer = setInterval(
      () => identity(s.handshake.auth.token).catch(() => s.disconnect(true)),
      30000,
    );
    s.once("disconnect", () => clearInterval(timer));
    s.on("join", async (channel, ack) => {
      try {
        check(!room && !busy);
        busy = true;
        check(
          await one(
            "select 1 from channels where channel_id=$1 and status='active' and (not restricted or exists(select 1 from channel_members where channel_id=$1 and user_id=$2))",
            id.parse(channel),
            u.user_id,
          ),
        );
        const target = "c" + channel;
        check(
          s.connected &&
            !room &&
            (io.sockets.adapter.rooms.get(target)?.size || 0) < 2,
        );
        check(
          ![...io.sockets.sockets.values()].some(
            (x) =>
              x !== s &&
              x.rooms.has(target) &&
              x.data.user.user_id === u.user_id,
          ),
        );
        room = target;
        s.join(room);
        const other = peer();
        if (other) {
          other.emit("peer", u.name, true);
          s.emit("peer", other.data.user.name, false);
        }
        ack?.(true);
        await audit(u, "joined", "channel", channel);
      } catch {
        if (typeof ack === "function") ack(false);
      } finally {
        busy = false;
      }
    });
    s.on("signal", (data) => {
      if (room) s.to(room).emit("signal", data);
    });
    s.on("press", async (connected, ack) => {
      if (!room || active || busy || typeof ack !== "function") return;
      busy = true;
      try {
        const other = peer(),
          ready = !!other && connected === true;
        const row = await one(
          `with e as (insert into communication_events(user_id,channel_id,event_type,event_status,details)
values($1,$2,'ptt',$3,$4) returning event_id)
insert into recordings(event_id,recording_status) select event_id,$5 from e returning event_id`,
          u.user_id,
          room.slice(1),
          ready ? "requested" : "failed",
          { connected: ready, peer: other?.data.user.user_id },
          ready ? "pending" : "missing",
        );
        active = row.event_id;
        if (!ready || !s.connected || peer() !== other) {
          await end(true);
          ack(null);
          return;
        }
        s.to(room).emit("speaking", active);
        timeout = setTimeout(() => end(true).catch(console.error), 65000);
        ack(active);
      } catch {
        ack(null);
      } finally {
        busy = false;
      }
    });
    s.on("mic", (key) => {
      if (active && key === active)
        query(
          "update communication_events set details=details||jsonb_build_object('micEnabled',now()) where event_id=$1 and not details?'micEnabled'",
          key,
        ).catch(() => s.disconnect(true));
    });
    s.on("release", (failed) => end(!!failed).catch(console.error));
    s.on("heard", async (key) => {
      if (!room || !id.safeParse(key).success) return;
      try {
        await query(
          `update communication_events set details=details||jsonb_build_object('receivedEnergy',now())
where event_id=$1 and channel_id=$2 and details->>'peer'=$3 and event_status='requested' and not details?'receivedEnergy'`,
          key,
          room.slice(1),
          u.user_id,
        );
      } catch {
        s.disconnect(true);
      }
    });
  });
};
