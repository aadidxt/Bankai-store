import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { all, get, run } from "./db";

export const SESSION_COOKIE = "store_admin";
const SESSION_DAYS = 30;

export type AdminUser = { id: number; email: string; name: string };

// ── Passwords ────────────────────────────────────────────────

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password: string, stored: string) {
  const [, salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(password, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function passwordProblem(pw: string) {
  if (pw.length < 10) return "Use at least 10 characters.";
  if (!/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) return "Use a mix of letters and numbers.";
  return null;
}

// ── Users ────────────────────────────────────────────────────

export const countUsers = () => get<{ n: number }>("SELECT COUNT(*) AS n FROM users")!.n;

export function listUsers() {
  return all("SELECT id, email, name, created_at, last_login_at FROM users ORDER BY id").map((r) => ({
    id: Number(r.id), email: String(r.email), name: String(r.name), createdAt: String(r.created_at), lastLoginAt: r.last_login_at ? String(r.last_login_at) : null,
  }));
}

export function createUser(email: string, name: string, password: string) {
  return run("INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)", email.trim().toLowerCase(), name.trim(), hashPassword(password)).id;
}

export function setPassword(userId: number, password: string) {
  run("UPDATE users SET password_hash = ? WHERE id = ?", hashPassword(password), userId);
  run("DELETE FROM sessions WHERE user_id = ?", userId);
}

export function checkPassword(userId: number, password: string) {
  const u = get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", userId);
  return !!u && verifyPassword(password, u.password_hash);
}

export const deleteUser = (id: number) => run("DELETE FROM users WHERE id = ?", id);

// ── Login rate limit (per email + per IP, in memory) ─────────

const attempts = new Map<string, { n: number; until: number }>();
export function rateLimited(key: string, now: number) {
  const a = attempts.get(key);
  return !!a && a.n >= 5 && a.until > now;
}
export function recordFailure(key: string, now: number) {
  const a = attempts.get(key);
  if (!a || a.until < now) attempts.set(key, { n: 1, until: now + 15 * 60_000 });
  else a.n++;
}
export const clearFailures = (key: string) => attempts.delete(key);

export function authenticate(email: string, password: string): AdminUser | null {
  const u = get<{ id: number; email: string; name: string; password_hash: string }>("SELECT * FROM users WHERE email = ?", email.trim().toLowerCase());
  // Always run scrypt so response time doesn't reveal whether the email exists.
  const ok = verifyPassword(password, u?.password_hash ?? "scrypt$00$00");
  if (!u || !ok) return null;
  return { id: Number(u.id), email: String(u.email), name: String(u.name) };
}

// ── Sessions ─────────────────────────────────────────────────

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  run(
    `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now','+${SESSION_DAYS} days'))`,
    sha(token),
    userId,
  );
  run("UPDATE users SET last_login_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?", userId);
  run("DELETE FROM sessions WHERE expires_at < strftime('%Y-%m-%dT%H:%M:%fZ','now')");
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE token_hash = ?", sha(token));
  jar.delete(SESSION_COOKIE);
}

export async function getAdmin(): Promise<AdminUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const u = get<{ id: number; email: string; name: string }>(
    `SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ','now')`,
    sha(token),
  );
  return u ? { id: Number(u.id), email: String(u.email), name: String(u.name) } : null;
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin(): Promise<AdminUser> {
  const user = await getAdmin();
  if (!user) redirect("/admin/login");
  return user;
}
