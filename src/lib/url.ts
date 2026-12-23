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
