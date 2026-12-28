const pool = require("./config/db"),
  jwt = require("jsonwebtoken"),
  { z } = require("zod");
const query = async (sql, ...args) => (await pool.query(sql, args)).rows;
const one = async (...args) => (await query(...args))[0];
function check(ok, status = 400, message = "Invalid request") {
  if (!ok) throw Object.assign(Error(message), { status });
}
const id = z.string().regex(/^[1-9]\d{0,17}$/);
const label = z.string().trim().min(1).max(100);
const secret = process.env.JWT_SECRET;
check(
  secret?.length >= 32,
  500,
  "Set JWT_SECRET with at least 32 random characters",
);
async function identity(token) {
  let data;
  try {
    data = jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch {
    check(false, 401);
  }
  const user = await one(
    "select user_id,name,email,role,revision from users where user_id=$1 and revision=$2 and account_status='active'",
    data.sub,
    data.rev,
  );
  check(user, 401);
  return user;
}
const role =
  (...roles) =>
  (req, res, next) => {
    check(roles.includes(req.user.role), 403);
    next();
  };
const admin = role("administrator"),
  review = role("administrator", "supervisor", "investigator"),
  investigate = role("administrator", "investigator");
const audit = (u, action, type = "user", key = u.user_id, details = {}) =>
  query(
    "insert into audit_logs(user_id,action,entity_type,entity_id,details) values($1,$2,$3,$4,$5)",
    u.user_id,
    action,
    type,
    key,
    details,
  );
module.exports = {
  query,
  one,
  id,
  label,
  identity,
  check,
  admin,
  review,
  investigate,
  role,
  audit,
  secret,
  z,
};
