require("dotenv").config({ quiet: true });
const pool = require("./config/db"),
  bcrypt = require("bcryptjs");
const sql = (name) =>
  require("fs")
    .readFileSync(__dirname + "/../database/" + name + ".sql", "utf8")
    .replace(/^\\.*$/gm, "");
async function init() {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    if (
      !(await c.query("select to_regclass('public.users') as existing")).rows[0]
        .existing
    )
      await c.query(sql("schema"));
    await c.query(sql("mvp"));
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (ADMIN_EMAIL) {
      if (
        !ADMIN_PASSWORD ||
        ADMIN_PASSWORD.length < 12 ||
        Buffer.byteLength(ADMIN_PASSWORD) > 72
      )
        throw Error("Set 12-72 byte admin password");
      await c.query(
        "insert into users(name,email,password_hash,role) values('Control', $1,$2,'administrator') on conflict(email) do nothing",
        [ADMIN_EMAIL.toLowerCase(), await bcrypt.hash(ADMIN_PASSWORD, 12)],
      );
    }
    await c.query("COMMIT");
  } finally {
    c.release(true);
  }
}
if (require.main === module) init().finally(() => pool.end());
module.exports = init;
