const DOMAIN_LINK =
  /\b[a-z0-9-]+\.(com|ru|net|org|io|me|tv|info|xyz|app|dev|site|online|shop|store|club|pro|ai|co|us|uk|de|fr|it|es|nl|pl|ua|by|kz)\b/i;
const EMAIL_LINK = /\b[\w.-]+@[\w.-]+\.\w+\b/;

export const CHEST_TEXT_LINK_ERROR =
  "В названии и описании сундука нельзя размещать ссылки. Ссылку укажи в отдельном поле URL.";

export function containsLink(text: string): boolean {
  if (!text) return false;
  const lower = text.toLowerCase();
  if (
    lower.includes("http://") ||
    lower.includes("https://") ||
    lower.includes("www.") ||
    lower.includes("ftp://") ||
    lower.includes("mailto:")
  ) {
    return true;
  }
  return DOMAIN_LINK.test(text) || EMAIL_LINK.test(text);
}

export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 500) {
    throw new Error("Нужна ссылка http или https, до 500 символов.");
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Нужна ссылка http или https, до 500 символов.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Нужна ссылка http или https, до 500 символов.");
  }
  parsed.username = "";
  parsed.password = "";
  parsed.hash = "";
  parsed.hostname = parsed.hostname.toLowerCase();
  let path = parsed.pathname || "/";
  if (path.length > 1) path = path.replace(/\/+$/, "");
  parsed.pathname = path || "/";
  const entries = [...parsed.searchParams.entries()].sort((a, b) =>
    a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0]),
  );
  parsed.search = "";
  for (const [key, value] of entries) parsed.searchParams.append(key, value);
  const normalized = parsed.toString();
  if (normalized.length > 500) {
    throw new Error("Нужна ссылка http или https, до 500 символов.");
  }
  return normalized;
}
