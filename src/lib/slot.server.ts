import { getSql } from "@/lib/db";
import { CHEST_TEXT_LINK_ERROR, containsLink, normalizeUrl } from "@/lib/url";
import { cooldownText } from "@/lib/copy";
import {
  clearAdmin,
  ensureUser,
  fingerprint,
  getAdminSession,
  grantAdmin,
  adminConfigured,
  checkAdminPassword,
  isAdmin,
} from "@/lib/session.server";

export type PostCard = {
  id: string;
  story: string;
  url: string;
  createdAt: string;
};

export type FeedPayload = {
  posts: PostCard[];
  posted: boolean;
  canPost: boolean;
  awaiting: boolean;
  cooldownHours: number | null;
  cooldownLabel: string | null;
};

export type ChestCard = {
  id: string;
  title: string;
  description: string | null;
  url: string;
  createdAt: string;
};

export type ChestsPayload = {
  hasPost: boolean;
  chests: ChestCard[];
};

export type AdminPost = PostCard & { status: "visible" | "hidden" };

export type AdminChest = {
  id: string;
  title: string;
  url: string;
  description: string | null;
  status: "visible" | "hidden";
  createdAt: string;
};

export type ActionResult = { ok: true } | { ok: false; error: string };

function redirectTo(location: string, freshCookie: string | null): Response {
  const headers = new Headers({ location });
  if (freshCookie) headers.append("set-cookie", freshCookie);
  return new Response(null, { status: 302, headers });
}

function asIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return "";
}

function asText(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String(error.code) : "";
  if (code === "23505") return true;
  const message = "message" in error ? String(error.message) : "";
  return /duplicate key|unique constraint/i.test(message);
}

function validateStory(raw: string): string | null {
  const story = raw.trim();
  if (story.length < 10 || story.length > 2000) return null;
  return story;
}

function validateUrl(raw: string): string | null {
  const url = raw.trim();
  if (url.length < 8 || url.length > 500) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  return parsed.toString();
}

function isUuid(value: string | null): value is string {
  return Boolean(value && /^[0-9a-f-]{36}$/i.test(value));
}

function safeHttp(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function sameLink(stored: string, normalized: string, raw: string): boolean {
  try {
    return normalizeUrl(stored) === normalized;
  } catch {
    return stored.trim() === raw.trim();
  }
}

const DEFAULT_REFERRAL_URL = "https://market.yandex.ru/cc/BtsGFu";

async function userHasPost(userId: string): Promise<boolean> {
  const sql = await getSql();
  const rows = await sql<{ id: string }>`
    select id::text as id from posts where user_id = ${userId}::uuid limit 1
  `;
  return Boolean(rows[0]);
}

async function slotState(userId: string): Promise<{
  posted: boolean;
  canPost: boolean;
  awaiting: boolean;
  cooldownHours: number | null;
}> {
  const posted = await userHasPost(userId);
  if (posted) return { posted: true, canPost: false, awaiting: false, cooldownHours: null };
  const sql = await getSql();
  const pending = await sql<{ confirmed_at: unknown }>`
    select confirmed_at
    from clicks
    where user_id = ${userId}::uuid
      and status = 'pending'
      and expires_at > now()
    order by created_at desc
    limit 1
  `;
  const recent = await sql<{ seconds: string | number }>`
    select extract(epoch from (created_at + interval '24 hours' - now())) as seconds
    from clicks
    where user_id = ${userId}::uuid
      and created_at > now() - interval '24 hours'
      and status <> 'pending'
    order by created_at desc
    limit 1
  `;
  const seconds = recent[0] ? Number(recent[0].seconds) : 0;
  const open = Boolean(pending[0]);
  const confirmed = open && pending[0].confirmed_at != null;
  const cooldownHours =
    !open && Number.isFinite(seconds) && seconds > 0
      ? Math.max(1, Math.ceil(seconds / 3600))
      : null;
  return { posted: false, canPost: confirmed, awaiting: open && !confirmed, cooldownHours };
}

export async function loadFeed(): Promise<FeedPayload> {
  const { id } = await ensureUser();
  const sql = await getSql();
  const rows = await sql<{
    id: string;
    story: string;
    url: string;
    created_at: unknown;
  }>`
    select p.id::text as id, p.story, p.url, p.created_at
    from random_visible_posts(50) p
  `;
  const slot = await slotState(id);
  return {
    posts: rows.map((row) => ({
      id: row.id,
      story: row.story,
      url: row.url,
      createdAt: asIso(row.created_at),
    })),
    canPost: slot.canPost,
    awaiting: slot.awaiting,
    posted: slot.posted,
    cooldownHours: slot.cooldownHours,
    cooldownLabel: slot.cooldownHours ? cooldownText(slot.cooldownHours) : null,
  };
}

function referralLocation(clickId: string): string {
  const raw = process.env.REFERRAL_URL?.trim() || DEFAULT_REFERRAL_URL;
  const url = new URL(raw);
  url.searchParams.set("subid", clickId);
  return url.toString();
}

export async function handleGo(request: Request): Promise<Response> {
  const user = await ensureUser();
  if (await userHasPost(user.id)) {
    const back = new URL("/", request.url);
    back.searchParams.set("notice", "posted");
    return redirectTo(back.toString(), user.freshCookie);
  }

  const sql = await getSql();
  const recent = await sql<{
    id: string;
    status: string;
    alive: unknown;
    seconds: string | number;
    confirmed_at: unknown;
  }>`
    select
      id::text as id,
      status,
      expires_at > now() as alive,
      extract(epoch from (created_at + interval '24 hours' - now())) as seconds,
      confirmed_at
    from clicks
    where user_id = ${user.id}::uuid
      and created_at > now() - interval '24 hours'
    order by created_at desc
    limit 1
  `;
  const row = recent[0];
  if (row) {
    const alive = row.alive === true || row.alive === "t" || row.alive === "true";
    if (row.status === "pending" && alive) {
      if (row.confirmed_at != null) {
        const back = new URL("/new", request.url);
        return redirectTo(back.toString(), user.freshCookie);
      }
      return redirectTo(referralLocation(row.id), user.freshCookie);
    }
    const seconds = Number(row.seconds);
    const hours = Math.max(1, Math.ceil((Number.isFinite(seconds) ? seconds : 3600) / 3600));
    const back = new URL("/", request.url);
    back.searchParams.set("notice", "cooldown");
    back.searchParams.set("hours", String(hours));
    return redirectTo(back.toString(), user.freshCookie);
  }

  const meta = fingerprint(request);
  const inserted = await sql<{ id: string }>`
    insert into clicks (user_id, expires_at, ip_hash, ua_hash, status)
    values (
      ${user.id}::uuid,
      now() + interval '24 hours',
      ${meta.ipHash},
      ${meta.uaHash},
      'pending'
    )
    returning id::text as id
  `;
  return redirectTo(referralLocation(inserted[0].id), user.freshCookie);
}

export async function handleOutbound(request: Request): Promise<Response> {
  const current = new URL(request.url);
  const postId = current.searchParams.get("post");
  const chestId = current.searchParams.get("chest");
  const sql = await getSql();

  if (isUuid(postId)) {
    const rows = await sql<{ url: string }>`
      select url from posts
      where id = ${postId}::uuid
        and status = 'visible'
      limit 1
    `;
    const target = rows[0] ? safeHttp(rows[0].url) : null;
    if (!target) return redirectTo(new URL("/", request.url).toString(), null);
    return redirectTo(target, null);
  }

  if (isUuid(chestId)) {
    const rows = await sql<{ url: string }>`
      select url from chests
      where id = ${chestId}::uuid
        and status = 'visible'
      limit 1
    `;
    const target = rows[0] ? safeHttp(rows[0].url) : null;
    if (!target) return redirectTo(new URL("/chests", request.url).toString(), null);
    return redirectTo(target, null);
  }

  return redirectTo(new URL("/", request.url).toString(), null);
}

export async function loadReturn(): Promise<{ posted: boolean; pending: boolean; confirmed: boolean }> {
  const { id } = await ensureUser();
  if (await userHasPost(id)) return { posted: true, pending: false, confirmed: false };
  const sql = await getSql();
  const rows = await sql<{ confirmed_at: unknown }>`
    select confirmed_at
    from clicks
    where user_id = ${id}::uuid
      and status = 'pending'
      and expires_at > now()
    order by created_at desc
    limit 1
  `;
  if (!rows[0]) return { posted: false, pending: false, confirmed: false };
  return { posted: false, pending: true, confirmed: rows[0].confirmed_at != null };
}

export async function confirmReturn(): Promise<{ dest: "home" | "go" | "new" }> {
  const { id } = await ensureUser();
  if (await userHasPost(id)) return { dest: "home" };
  const sql = await getSql();
  const rows = await sql<{ id: string }>`
    update clicks
    set confirmed_at = coalesce(confirmed_at, now())
    where id = (
      select id from clicks
      where user_id = ${id}::uuid
        and status = 'pending'
        and expires_at > now()
      order by created_at desc
      limit 1
    )
    returning id::text as id
  `;
  if (!rows[0]) return { dest: "go" };
  return { dest: "new" };
}

export async function createPost(input: { story: string; url: string }): Promise<ActionResult> {
  const story = validateStory(input.story);
  if (!story) return { ok: false, error: "История — от 10 до 2000 символов." };
  const url = validateUrl(input.url);
  if (!url) return { ok: false, error: "Нужна ссылка http или https, до 500 символов." };

  const { id } = await ensureUser();
  if (await userHasPost(id)) return { ok: false, error: "Ты уже разместил ссылку" };
  const sql = await getSql();
  try {
    const rows = await sql<{ id: string }>`
      with picked as (
        update clicks
        set status = 'used', used_at = now()
        where id = (
          select id from clicks
          where user_id = ${id}::uuid
            and status = 'pending'
            and confirmed_at is not null
            and expires_at > now()
          order by created_at desc
          limit 1
        )
        returning id, user_id
      )
      insert into posts (user_id, click_id, story, url)
      select user_id, id, ${story}, ${url} from picked
      returning id::text as id
    `;
    if (!rows[0]) return { ok: false, error: "Сначала перейди по ссылке" };
    return { ok: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      const message = error instanceof Error ? error.message : "";
      if (/posts_one_per_user|user_id/i.test(message)) {
        return { ok: false, error: "Ты уже разместил ссылку" };
      }
      return { ok: false, error: "Этот клик уже использован" };
    }
    throw error;
  }
}

const DUPLICATE_CHEST_URL =
  "Эта ссылка уже используется. Укажи другую ссылку — она не должна совпадать со ссылкой из твоего поста или предыдущих сундуков.";

function cleanTitle(raw: string): string | null {
  const title = raw.trim();
  if (title.length < 3 || title.length > 120) return null;
  return title;
}

function cleanDescription(raw: string): string | null | false {
  const description = raw.trim();
  if (!description) return null;
  if (description.length > 500) return false;
  return description;
}

export async function loadChests(): Promise<ChestsPayload> {
  const { id } = await ensureUser();
  const sql = await getSql();
  const rows = await sql<{
    id: string;
    title: string;
    description: string | null;
    url: string;
    created_at: unknown;
  }>`
    select c.id::text as id, c.title, c.description, c.url, c.created_at
    from random_visible_chests(50) c
  `;
  const post = await sql<{ id: string }>`
    select id::text as id from posts where user_id = ${id}::uuid limit 1
  `;
  return {
    hasPost: Boolean(post[0]),
    chests: rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description ? asText(row.description) : null,
      url: row.url,
      createdAt: asIso(row.created_at),
    })),
  };
}

export async function loadChestForm(): Promise<{ hasPost: boolean }> {
  const { id } = await ensureUser();
  const sql = await getSql();
  const posts = await sql<{ id: string }>`
    select id::text as id from posts where user_id = ${id}::uuid limit 1
  `;
  return { hasPost: Boolean(posts[0]) };
}

export async function createChest(input: {
  title: string;
  url: string;
  description: string;
}): Promise<ActionResult> {
  const title = cleanTitle(input.title);
  if (!title) return { ok: false, error: "Название — от 3 до 120 символов." };
  const description = cleanDescription(input.description);
  if (description === false) return { ok: false, error: "Описание — до 500 символов." };
  if (containsLink(title) || (description !== null && containsLink(description))) {
    return { ok: false, error: CHEST_TEXT_LINK_ERROR };
  }
  let url: string;
  try {
    url = normalizeUrl(input.url);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Нужна ссылка http или https, до 500 символов.",
    };
  }

  const { id } = await ensureUser();
  const sql = await getSql();
  const posts = await sql<{ url: string }>`
    select url from posts where user_id = ${id}::uuid limit 1
  `;
  if (!posts[0]) return { ok: false, error: "Сначала размести пост" };
  const ownChests = await sql<{ url: string }>`
    select url from chests where user_id = ${id}::uuid
  `;
  const taken = [posts[0].url, ...ownChests.map((row) => row.url)].some((stored) =>
    sameLink(stored, url, input.url),
  );
  if (taken) return { ok: false, error: DUPLICATE_CHEST_URL };

  try {
    const rows = await sql<{ id: string }>`
      insert into chests (user_id, title, url, description, status)
      values (${id}::uuid, ${title}, ${url}, ${description}, 'visible')
      returning id::text as id
    `;
    if (!rows[0]) return { ok: false, error: "Не получилось сохранить сундук" };
    return { ok: true };
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, error: "Не получилось сохранить сундук" };
    throw error;
  }
}

export type AdminPayload =
  | {
      authed: false;
      configured: boolean;
      posts: [];
      chests: [];
    }
  | {
      authed: true;
      configured: true;
      posts: AdminPost[];
      chests: AdminChest[];
    };

export async function loadAdmin(): Promise<AdminPayload> {
  await ensureUser();
  if (!getAdminSession()) {
    return { authed: false, configured: adminConfigured(), posts: [], chests: [] };
  }
  const sql = await getSql();
  const rows = await sql<{
    id: string;
    story: string;
    url: string;
    status: string;
    created_at: unknown;
  }>`
    select id::text as id, story, url, status, created_at
    from posts
    order by created_at desc
    limit 200
  `;
  const chests = await sql<{
    id: string;
    title: string;
    url: string;
    description: string | null;
    status: string;
    created_at: unknown;
  }>`
    select id::text as id, title, url, description, status, created_at
    from chests
    order by created_at desc
    limit 200
  `;
  return {
    authed: true,
    configured: true,
    posts: rows.map((row) => ({
      id: row.id,
      story: row.story,
      url: row.url,
      status: row.status === "hidden" ? "hidden" : "visible",
      createdAt: asIso(row.created_at),
    })),
    chests: chests.map((row) => ({
      id: row.id,
      title: row.title,
      url: row.url,
      description: row.description ? asText(row.description) : null,
      status: row.status === "hidden" ? "hidden" : "visible",
      createdAt: asIso(row.created_at),
    })),
  };
}

export async function loginAdmin(password: string): Promise<ActionResult> {
  if (!adminConfigured()) return { ok: false, error: "Админка не настроена" };
  if (!checkAdminPassword(password)) return { ok: false, error: "Неверный пароль" };
  grantAdmin();
  return { ok: true };
}

export async function logoutAdmin(): Promise<{ ok: true }> {
  clearAdmin();
  return { ok: true };
}

export async function togglePost(postId: string): Promise<ActionResult> {
  if (!isAdmin()) return { ok: false, error: "Нет доступа" };
  if (!/^[0-9a-f-]{36}$/i.test(postId)) return { ok: false, error: "Пост не найден" };
  const sql = await getSql();
  const rows = await sql<{ id: string }>`
    update posts
    set status = case when status = 'visible' then 'hidden' else 'visible' end
    where id = ${postId}::uuid
    returning id::text as id
  `;
  if (!rows[0]) return { ok: false, error: "Пост не найден" };
  return { ok: true };
}

export async function deleteChest(chestId: string): Promise<ActionResult> {
  if (!isAdmin()) return { ok: false, error: "Нет доступа" };
  if (!/^[0-9a-f-]{36}$/i.test(chestId)) return { ok: false, error: "Сундук не найден" };
  const sql = await getSql();
  const rows = await sql<{ id: string }>`
    delete from chests where id = ${chestId}::uuid returning id::text as id
  `;
  if (!rows[0]) return { ok: false, error: "Сундук не найден" };
  return { ok: true };
}

export async function toggleChest(chestId: string): Promise<ActionResult> {
  if (!isAdmin()) return { ok: false, error: "Нет доступа" };
  if (!/^[0-9a-f-]{36}$/i.test(chestId)) return { ok: false, error: "Сундук не найден" };
  const sql = await getSql();
  const rows = await sql<{ id: string }>`
    update chests
    set status = case when status = 'visible' then 'hidden' else 'visible' end
    where id = ${chestId}::uuid
    returning id::text as id
  `;
  if (!rows[0]) return { ok: false, error: "Сундук не найден" };
  return { ok: true };
}
