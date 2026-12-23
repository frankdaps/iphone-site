import { createHash } from "node:crypto";
import { getCookie, getRequestProtocol, setCookie } from "@tanstack/react-start/server";
import { getSql } from "@/lib/db";

const SID = "sid";
const ADMIN = "admin_ok";
const YEAR = 60 * 60 * 24 * 365;

export const DEFAULT_ADMIN_PASSWORD = "slot-admin";

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function adminPassword(): string {
  const fromEnv = process.env.ADMIN_PASSWORD?.trim();
  return fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_ADMIN_PASSWORD;
}

export function adminUsesDefault(): boolean {
  const fromEnv = process.env.ADMIN_PASSWORD?.trim();
  return !fromEnv;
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
  const token = getCookie(ADMIN);
  if (!token) return false;
  return token === sha256(`admin:${adminPassword()}`);
}

export function grantAdmin(): void {
  writeCookie(ADMIN, sha256(`admin:${adminPassword()}`), 60 * 60 * 12);
}

export function clearAdmin(): void {
  writeCookie(ADMIN, "", 0);
}
