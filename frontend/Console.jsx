import React, { useState, useRef, useEffect } from "react";
import { io } from "socket.io-client";
import { Mic, Radio, Headphones } from "lucide-react";
export default function Console({ session, channels, api, notify }) {
  const [channel, setChannel] = useState(""),
    [state, set] = useState("Offline"),
    [peer, name] = useState(""),
    [capture, record] = useState(""),
    [incoming, receive] = useState(false);
  const audio = useRef(),
    current = useRef();
  useEffect(() => () => current.current?.leave(), []);
  async function join() {
    set("Starting");
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return set("Microphone unavailable");
    }
    if (!audio.current) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const track = stream.getAudioTracks()[0];
    track.enabled = false;
    const s = io({ auth: { token: session.token }, reconnection: false });
    let pc,
      held = false,
      rec,
      key,
      start,
      limit,
      watch,
      candidates = [],
      waiting = false;
    function stop(failed = false) {
      held = false;
      clearTimeout(limit);
      track.enabled = false;
      if (!key) return;
      s.emit("release", failed);
      const event = key;
      key = null;
      if (rec?.state === "recording") {
        rec.elapsed = performance.now() - start;
        rec.stop();
        record("Verifying audio");
      } else {
        record("Recording failed");
        api("/events/" + event + "/failure", "POST").catch(notify);
      }
      rec = null;
    }
    function reset() {
      stop(true);
      pc?.close();
      pc = null;
      name("");
      receive(false);
      clearInterval(watch);
      candidates = [];
    }
    function leave() {
      reset();
      track.stop();
      current.current = null;
      s.disconnect();
      set("Offline");
      window.removeEventListener("blur", blur);
    }
    const blur = () => stop(true);
    window.addEventListener("blur", blur);
    track.onended = leave;
    s.on("disconnect", () => {
      if (current.current) leave();
    });
    s.on("connect_error", () => {
      leave();
      notify("Signaling unavailable");
    });
    s.on("connect", () => {
      set("Waiting for peer");
      s.emit("join", channel, (ok) => {
        if (!ok) {
          leave();
          notify("Channel closed or full");
        }
      });
    });
    s.on("gone", () => {
      reset();
      set("Waiting for peer");
    });
    s.on("peer", async (other, offer) => {
      name(other);
      set("Connecting");
      pc = new RTCPeerConnection();
      pc.addTrack(track, stream);
      pc.ontrack = (e) => {
        audio.current.srcObject = e.streams[0];
        audio.current
          .play()
          .catch(() => notify("Press play to hear the channel"));
      };
      pc.onicecandidate = (e) => {
        if (e.candidate) s.emit("signal", { ice: e.candidate });
      };
      pc.onconnectionstatechange = () => {
        if (!pc) return;
        if (pc.connectionState === "connected") set("Connected");
        if (["disconnected", "failed"].includes(pc.connectionState)) {
          stop(true);
          set("Link lost");
        }
      };
      if (offer) {
        await pc.setLocalDescription();
        s.emit("signal", { description: pc.localDescription });
      }
    });
    s.on("signal", async ({ ice, description }) => {
      try {
        if (ice) {
          if (!pc?.remoteDescription) candidates.push(ice);
          else await pc.addIceCandidate(ice);
        } else {
          await pc.setRemoteDescription(description);
          for (const candidate of candidates)
            await pc.addIceCandidate(candidate);
          candidates = [];
          if (description.type === "offer") {
            await pc.setLocalDescription();
            s.emit("signal", { description: pc.localDescription });
          }
        }
      } catch {
        leave();
        notify("Connection failed");
      }
    });
    s.on("speaking", (event) => {
      receive(true);
      let baseline;
      clearInterval(watch);
      watch = setInterval(async () => {
        const stats = await pc?.getStats();
        stats?.forEach((r) => {
          if (r.type === "inbound-rtp" && r.kind === "audio") {
            baseline ??= r.totalAudioEnergy;
            if (r.totalAudioEnergy > baseline) {
              s.emit("heard", event);
              clearInterval(watch);
            }
          }
        });
      }, 120);
    });
    s.on("quiet", () => {
      receive(false);
      clearInterval(watch);
    });
    function press() {
      if (held || waiting || pc?.connectionState !== "connected") return;
      held = true;
      waiting = true;
      s.timeout(5000).emit("press", true, (error, event) => {
        waiting = false;
        if (error || !event) {
          held = false;
          s.emit("release", true);
          record("Request failed");
          return;
        }
        key = event;
        if (!held || pc?.connectionState !== "connected") {
          stop(true);
          return;
        }
        track.enabled = true;
        s.emit("mic", event);
        limit = setTimeout(stop, 60000);
        try {
          const recorder = new MediaRecorder(stream, {
            mimeType: "audio/webm;codecs=opus",
          });
          rec = recorder;
          const chunks = [];
          rec.ondataavailable = (e) => chunks.push(e.data);
          rec.onstop = async () => {
            try {
              await api(
                "/events/" + event + "/audio",
                "POST",
                new Blob(chunks, { type: "audio/webm" }),
                { "X-Duration-Ms": String(recorder.elapsed) },
              );
              if (!key) record("Audio verified");
            } catch {
              if (!key) record("Recording failed · review required");
            }
          };
          rec.onerror = () => {
            recorder.onstop = null;
            if (key === event) {
              rec = null;
              stop(true);
            } else {
              record("Recording failed");
              api("/events/" + event + "/failure", "POST").catch(notify);
            }
          };
          start = performance.now();
          rec.start();
          record("Recording • mic live");
        } catch {
          record("Mic live • recording failed");
        }
      });
    }
    current.current = { press, stop, leave };
  }
  const ready = state === "Connected";
  return (
    <div className="split">
      <article className="radio">
        <small>TRANSMITTER / 01</small>
        <h2>
          {channels.find((c) => c.channel_id === channel)?.channel_name ||
            "Select a channel"}
        </h2>
        <div
          className={
            "wave " + (incoming || capture.includes("live") ? "live" : "")
          }
        >
          {Array.from({ length: 55 }, (_, i) => (
            <i
              key={i}
              style={{
                height: 8 + Math.abs(Math.sin(i * 13) * Math.cos(i / 8)) * 54,
              }}
            />
          ))}
        </div>
        <button
          className="ptt"
          disabled={!ready}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            current.current.press();
          }}
          onPointerCancel={() => current.current?.stop(true)}
          onLostPointerCapture={() => current.current?.stop()}
          onPointerUp={() => current.current?.stop()}
          onKeyDown={(e) => {
            if (e.key === " " && !e.repeat) current.current.press();
          }}
          onKeyUp={() => current.current?.stop()}
          onBlur={() => current.current?.stop()}
        >
          <Mic size={40} />
          Hold to talk
        </button>
        <h3>{capture || "Microphone muted"}</h3>
        <p>Release to mute · 60 second limit</p>
      </article>
      <article>
        <h2>
          <Radio /> Channel link
        </h2>
        <select
          aria-label="Channel"
          disabled={!!current.current}
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
        >
          <option value="">Choose channel</option>
          {channels
            .filter((c) => c.status === "active")
            .map((c) => (
              <option key={c.channel_id} value={c.channel_id}>
                {c.channel_name}
              </option>
            ))}
        </select>
        <p>PTT audio is recorded for investigation. Use headphones.</p>
        <button
          disabled={!channel || state === "Starting"}
          onClick={() => (current.current ? current.current.leave() : join())}
        >
          {current.current ? "Leave channel" : "Join channel"}
        </button>
        <hr />
        <small>LINK STATUS</small>
        <h2>{state}</h2>
        <h3>
          <Headphones /> {peer || "No peer"} {incoming && " · PTT active"}
        </h3>
        <audio controls ref={audio} autoPlay />
      </article>
    </div>
  );
}
