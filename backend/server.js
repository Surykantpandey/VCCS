require("dotenv").config({ quiet: true });
const express = require("express"),
  app = express(),
  server = require("http").createServer(app);
const io = new (require("socket.io").Server)(server, {
  maxHttpBufferSize: 65536,
});
const evidence = require("./evidence");
app.use(
  require("helmet")({
    contentSecurityPolicy: {
      directives: {
        mediaSrc: ["'self'", "blob:"],
        upgradeInsecureRequests: null,
      },
    },
  }),
);
app.use(
  "/api",
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  },
  express.json({ limit: "32kb" }),
);
app.get("/", (req, res) =>
  req.accepts(["text", "html"]) === "html"
    ? res.sendFile(__dirname + "/index.html")
    : res.send("VCCS Backend is running!"),
);
app.use(express.static(__dirname + "/dist"));
require("./accounts")(app, io);
require("./radio")(io);
evidence.routes(app);
require("./investigation")(app);
app.use((req, res) => res.status(404).json({ error: "Unknown route" }));
app.use((e, req, res, next) => {
  const status =
    e.name === "ZodError" || e.code === "23503"
      ? 400
      : e.code === "23505"
        ? 409
        : e.status || 500;
  if (status === 500) console.error(e.code || e.name);
  res
    .status(status)
    .json({
      error:
        {
          400: "Check your input",
          401: "Invalid credentials or expired session",
          403: "Access denied",
          404: "Unavailable",
          409: "Conflict or unavailable evidence",
          413: "Upload too large",
          422: "Recording verification failed",
          503: "Local transcription unavailable or no speech detected",
        }[status] || "Request failed",
    });
});
async function start(port = process.env.PORT || 5000) {
  await evidence.inspect();
  let scanning = false;
  const timer = setInterval(async () => {
    if (scanning) return;
    scanning = true;
    try {
      await evidence.inspect();
    } catch (e) {
      console.error(e.code);
    } finally {
      scanning = false;
    }
  }, 30000);
  server.once("close", () => clearInterval(timer));
  return server.listen(port, () =>
    console.log("VCCS listening on", server.address().port),
  );
}
if (require.main === module) start();
module.exports = { start, io };
