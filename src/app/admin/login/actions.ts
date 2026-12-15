"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import {
  authenticate, clearFailures, countUsers, createUser, endSession, passwordProblem, rateLimited, recordFailure, startSession,
} from "@/lib/server/auth";
import type { ActionResult } from "@/lib/server/form";

const fail = (error: string): ActionResult => ({ ok: false, error, at: Date.now() });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}

export async function loginAction(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(fd.get("password") ?? "").slice(0, 200);
  if (!email || !password) return fail("Enter your email and password.");

  const now = Date.now();
  const keys = [`e:${email}`, `ip:${await clientIp()}`];
  if (keys.some((k) => rateLimited(k, now))) return fail("Too many attempts. Please wait 15 minutes and try again.");

  const user = authenticate(email, password);
  if (!user) {
    keys.forEach((k) => recordFailure(k, now));
    return fail("That email and password don't match.");
  }
  keys.forEach(clearFailures);
  await startSession(user.id);
  redirect("/admin");
}

function sameSecret(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** First run only: create the owner account. */
export async function setupAction(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  if (countUsers() > 0) return fail("An admin account already exists. Please sign in.");
  const required = process.env.ADMIN_SETUP_KEY;
  if (required && !sameSecret(String(fd.get("setupKey") ?? ""), required)) return fail("The setup key is wrong.");

  const name = String(fd.get("name") ?? "").trim().slice(0, 80);
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(fd.get("password") ?? "");
  if (!name) return fail("Enter your name.");
  if (!EMAIL.test(email)) return fail("Enter a valid email address.");
  const problem = passwordProblem(password);
  if (problem) return fail(problem);
  if (password !== String(fd.get("confirm") ?? "")) return fail("The two passwords don't match.");

  const id = createUser(email, name, password);
  await startSession(id);
  redirect("/admin");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/login");
}
