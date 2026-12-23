import { createHash, timingSafeEqual } from "node:crypto";
import { getCookie, getRequestProtocol, setCookie } from "@tanstack/react-start/server";
import { getSql } from "@/lib/db";

const SID = "sid";
const ADMIN_COOKIE = "admin_session";
const ADMIN_SALT = "zachem-iphone-admin";
const YEAR = 60 * 60 * 24 * 365;
const WEEK = 60 * 60 * 24 * 7;

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function cookieSecure(): boolean {
  try {
    return getRequestProtocol() === "https";
  } catch {
    return false;
  }
}

function writeCookie(name: string, value: string, maxAge: number): string {
  const secure = cookieSecure();
  setCookie(name, value, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge,
    secure,
  });
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

function hashesEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD?.trim());
}

function expectedAdminToken(): string | null {
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!password) return null;
  return sha256(password + ADMIN_SALT);
}

export function getAdminSession(): boolean {
  const token = getCookie(ADMIN_COOKIE);
  const expected = expectedAdminToken();
  if (!token || !expected) return false;
  return hashesEqual(token, expected);
}

export function checkAdminPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD?.trim();
  if (!expected || !password) return false;
  return hashesEqual(sha256(password), sha256(expected));
}

export function grantAdmin(): void {
  const token = expectedAdminToken();
  if (!token) return;
  writeCookie(ADMIN_COOKIE, token, WEEK);
}

export function clearAdmin(): void {
  writeCookie(ADMIN_COOKIE, "", 0);
}

export function fingerprint(request: Request): { ipHash: string; uaHash: string } {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "unknown";
  const ua = request.headers.get("user-agent") ?? "";
  return { ipHash: sha256(ip), uaHash: sha256(ua) };
}

export async function ensureUser(): Promise<{ id: string; freshCookie: string | null }> {
  const sql = await getSql();
  const existing = getCookie(SID);
  if (existing) {
    const rows = await sql<{ id: string }>`
      select id::text as id from users where session_token = ${existing} limit 1
    `;
    if (rows[0]) return { id: rows[0].id, freshCookie: null };
  }
  const token = crypto.randomUUID();
  const rows = await sql<{ id: string }>`
    insert into users (session_token) values (${token}) returning id::text as id
  `;
  const freshCookie = writeCookie(SID, token, YEAR);
  return { id: rows[0].id, freshCookie };
}

export function isAdmin(): boolean {
  return getAdminSession();
}
